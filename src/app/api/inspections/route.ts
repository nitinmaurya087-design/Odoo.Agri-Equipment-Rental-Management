import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { query, withTransaction } from '@/lib/db'
import { generateCode } from '@/lib/utils'
import { shouldAutoCreateMaintenanceTask } from '@/lib/erp-rules'
import { createInAppNotification } from '@/lib/notifications'

const inspectionSchema = z.object({
  equipment_id: z.string().uuid(),
  contract_id: z.string().uuid().optional().nullable(),
  farmer_id: z.string().uuid().optional().nullable(),
  overall_result: z.enum(['PASS', 'FAIL', 'NEEDS_REPAIR']),
  checklist: z.record(z.string(), z.string()).default({}),
  damage_description: z.string().max(1000).optional().nullable(),
  damage_charge: z.number().min(0).default(0),
  fuel_level_pct: z.number().int().min(0).max(100).optional().nullable(),
  inspector_name: z.string().min(2).max(120),
  farmer_acknowledged: z.boolean().default(false),
  dispute_notes: z.string().max(500).optional().nullable(),
  return_meter_hours: z.number().min(0).optional().nullable(),
})

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  try {
    const [inspRes, taskRes] = await Promise.all([
      query(
        `SELECT ri.*, e.name AS equipment_name, f.full_name AS farmer_name, rc.contract_code
         FROM return_inspections ri
         LEFT JOIN equipment e ON e.id = ri.equipment_id
         LEFT JOIN farmers f ON f.id = ri.farmer_id
         LEFT JOIN rental_contracts rc ON rc.id = ri.contract_id
         ORDER BY ri.inspected_at DESC LIMIT 100`
      ),
      query(
        `SELECT mt.*, e.name AS equipment_name
         FROM maintenance_tasks mt
         LEFT JOIN equipment e ON e.id = mt.equipment_id
         ORDER BY mt.created_at DESC LIMIT 100`
      ),
    ])
    return NextResponse.json({ data: inspRes.rows, tasks: taskRes.rows })
  } catch {
    return NextResponse.json({ error: 'Inspection tables unavailable. Run migration 006.' }, { status: 503 })
  }
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse || !user) return errorResponse!

  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = inspectionSchema.safeParse(body.data)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed. Provide equipment_id, overall_result, and inspector_name.' }, { status: 400 })
  }
  const d = parsed.data

  try {
    const outcome = await withTransaction(async (client) => {
      const inspCode = generateCode('INS')
      const inserted = await client.query(
        `INSERT INTO return_inspections (
          inspection_code, equipment_id, contract_id, farmer_id, overall_result,
          checklist, damage_description, damage_charge, fuel_level_pct,
          inspector_name, farmer_acknowledged, dispute_notes, return_meter_hours, created_by
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING *`,
        [
          inspCode,
          d.equipment_id,
          d.contract_id || null,
          d.farmer_id || null,
          d.overall_result,
          JSON.stringify(d.checklist),
          d.damage_description || null,
          d.damage_charge,
          d.fuel_level_pct ?? null,
          d.inspector_name.trim(),
          d.farmer_acknowledged,
          d.dispute_notes || null,
          d.return_meter_hours ?? null,
          user.id,
        ]
      )
      const inspection = inserted.rows[0]
      let autoTask = null

      if (shouldAutoCreateMaintenanceTask(d.overall_result)) {
        // Block unsafe reassignment immediately
        await client.query(
          `UPDATE equipment SET status = 'maintenance', updated_at = NOW() WHERE id = $1`,
          [d.equipment_id]
        )

        const taskCode = generateCode('MT')
        const taskRes = await client.query(
          `INSERT INTO maintenance_tasks (
            task_code, equipment_id, inspection_id, contract_id, farmer_id,
            task_type, priority, failure_category, title, description,
            estimated_cost, status, created_by
          ) VALUES ($1,$2,$3,$4,$5,'inspection_failure',$6,'return_inspection',$7,$8,$9,'open',$10) RETURNING *`,
          [
            taskCode,
            d.equipment_id,
            inspection.id,
            d.contract_id || null,
            d.farmer_id || null,
            d.overall_result === 'FAIL' ? 'critical' : 'high',
            `Quality failure ${inspCode} (${d.overall_result})`,
            d.damage_description || 'Asset failed return inspection — repair and reinspection required before reassignment.',
            d.damage_charge,
            user.id,
          ]
        )
        autoTask = taskRes.rows[0]
      } else {
        // Passed return inspection — mark asset available if not otherwise locked
        await client.query(
          `UPDATE equipment SET status = 'available', updated_at = NOW() WHERE id = $1 AND status IN ('rented', 'maintenance')`,
          [d.equipment_id]
        )
      }

      if (d.contract_id && d.damage_charge > 0) {
        await client.query(
          `UPDATE rental_contracts
           SET damage_charges = damage_charges + $2,
               total_amount = total_amount + $2,
               updated_at = NOW()
           WHERE id = $1`,
          [d.contract_id, d.damage_charge]
        )
      }

      return { inspection, autoTask }
    })

    if (outcome.autoTask) {
      await createInAppNotification({
        title: `Inspection ${outcome.inspection.inspection_code} Failed — Asset Blocked`,
        message: `Auto-created maintenance task ${outcome.autoTask.task_code}. Reinspection required before rental.`,
        type: 'breakdown',
        priority: d.overall_result === 'FAIL' ? 'critical' : 'high',
        link: '/maintenance',
        equipment_id: d.equipment_id,
        farmer_id: d.farmer_id || null,
      })
    }

    return NextResponse.json(
      { data: outcome.inspection, autoMaintenanceTask: outcome.autoTask },
      { status: 201 }
    )
  } catch {
    return NextResponse.json({ error: 'Could not record return inspection.' }, { status: 500 })
  }
}
