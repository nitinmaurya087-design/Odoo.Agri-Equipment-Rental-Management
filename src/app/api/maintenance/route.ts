import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { query, withTransaction } from '@/lib/db'
import { createInAppNotification } from '@/lib/notifications'

const createSchema = z.object({
  kind: z.enum(['maintenance', 'breakdown']),
  equipment_id: z.string().uuid(),
  service_type: z.string().trim().max(120).optional(),
  labour_cost: z.number().min(0).optional(),
  spare_parts_cost: z.number().min(0).optional(),
  severity: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  issue_description: z.string().trim().max(1000).optional(),
})

const updateBreakdownSchema = z.object({
  id: z.string().uuid(),
  repair_status: z.enum(['reported', 'in_progress', 'resolved']),
})

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const [m, b] = await Promise.all([
    query('SELECT * FROM maintenance_records ORDER BY service_date DESC'),
    query('SELECT * FROM breakdown_reports ORDER BY reported_date DESC'),
  ])
  return NextResponse.json({ maintenance: m.rows, breakdowns: b.rows })
}

export async function POST(request: Request) {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = createSchema.safeParse(body.data)
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  const d = parsed.data

  if (d.kind === 'breakdown') {
    try {
      const result = await withTransaction(async (client) => {
        const dup = await client.query<{ id: string }>(
          `SELECT id FROM breakdown_reports
           WHERE equipment_id = $1 AND repair_status IN ('reported', 'in_progress')
           LIMIT 1`,
          [d.equipment_id]
        )
        if (dup.rows.length > 0) {
          return {
            status: 409 as const,
            error: 'An active breakdown report already exists for this equipment.',
          }
        }
        const inserted = await client.query(
          `INSERT INTO breakdown_reports (equipment_id, severity, issue_description, repair_status)
           VALUES ($1,$2,$3,'reported') RETURNING *`,
          [d.equipment_id, d.severity || 'high', d.issue_description || 'Equipment breakdown reported']
        )
        await client.query("UPDATE equipment SET status = 'breakdown' WHERE id = $1", [d.equipment_id])
        return { status: 201 as const, data: inserted.rows[0] }
      })

      if ('error' in result) {
        return NextResponse.json({ error: result.error }, { status: result.status })
      }
      await createInAppNotification({
        title: 'Equipment Breakdown Alert',
        message: d.issue_description || 'Breakdown reported.',
        type: 'breakdown',
        priority: 'high',
        link: '/maintenance',
        equipment_id: d.equipment_id,
      })
      return NextResponse.json({ data: result.data }, { status: 201 })
    } catch {
      return NextResponse.json({ error: 'Failed to create breakdown report.' }, { status: 500 })
    }
  }

  const labour = d.labour_cost || 0
  const parts = d.spare_parts_cost || 0
  const { rows } = await query(
    `INSERT INTO maintenance_records (equipment_id, service_type, labour_cost, spare_parts_cost, total_cost, status)
     VALUES ($1,$2,$3,$4,$5,'completed') RETURNING *`,
    [d.equipment_id, d.service_type || 'Routine Service', labour, parts, labour + parts]
  )
  return NextResponse.json({ data: rows[0] }, { status: 201 })
}

export async function PATCH(request: Request) {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = updateBreakdownSchema.safeParse(body.data)
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  const { id, repair_status } = parsed.data

  try {
    const result = await withTransaction(async (client) => {
      const existing = await client.query<{ id: string; equipment_id: string }>(
        'SELECT id, equipment_id FROM breakdown_reports WHERE id = $1 FOR UPDATE',
        [id]
      )
      if (existing.rows.length === 0) {
        return { status: 404 as const, error: 'Breakdown report not found.' }
      }
      const updated = await client.query(
        'UPDATE breakdown_reports SET repair_status = $2 WHERE id = $1 RETURNING *',
        [id, repair_status]
      )
      const equipmentId = existing.rows[0].equipment_id
      if (repair_status === 'resolved') {
        const otherOpen = await client.query<{ id: string }>(
          `SELECT id FROM breakdown_reports
           WHERE equipment_id = $1 AND id <> $2 AND repair_status IN ('reported', 'in_progress')
           LIMIT 1`,
          [equipmentId, id]
        )
        if (otherOpen.rows.length === 0) {
          await client.query(
            "UPDATE equipment SET status = 'available' WHERE id = $1 AND status = 'breakdown'",
            [equipmentId]
          )
        }
      } else {
        await client.query("UPDATE equipment SET status = 'breakdown' WHERE id = $1", [equipmentId])
      }
      return { status: 200 as const, data: updated.rows[0] }
    })

    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status })
    }
    return NextResponse.json({ data: result.data })
  } catch {
    return NextResponse.json({ error: 'Failed to update breakdown report.' }, { status: 500 })
  }
}
