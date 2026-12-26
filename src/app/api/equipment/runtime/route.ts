import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { query, withTransaction } from '@/lib/db'
import { computeMaintenanceAlert, validateRuntimeMeter } from '@/lib/erp-rules'

const runtimeSchema = z.object({
  equipment_id: z.string().uuid(),
  contract_id: z.string().uuid().optional().nullable(),
  job_id: z.string().uuid().optional().nullable(),
  reading_hours: z.number().min(0),
  is_admin_correction: z.boolean().default(false),
  correction_reason: z.string().max(400).optional().nullable(),
})

export async function GET(request: Request) {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const equipmentId = new URL(request.url).searchParams.get('equipment_id')
  try {
    const logsRes = equipmentId
      ? await query(
          `SELECT rl.*, e.name AS equipment_name, e.serial_number
           FROM equipment_runtime_logs rl
           LEFT JOIN equipment e ON e.id = rl.equipment_id
           WHERE rl.equipment_id = $1
           ORDER BY rl.recorded_at DESC LIMIT 100`,
          [equipmentId]
        )
      : await query(
          `SELECT rl.*, e.name AS equipment_name, e.serial_number
           FROM equipment_runtime_logs rl
           LEFT JOIN equipment e ON e.id = rl.equipment_id
           ORDER BY rl.recorded_at DESC LIMIT 100`
        )
    const assetsRes = await query(
      `SELECT id, equipment_code, name, serial_number, status, current_engine_hours, service_interval_hours, last_service_hours, next_service_hours
       FROM equipment WHERE is_archived = FALSE ORDER BY name ASC`
    )
    const alerts = assetsRes.rows.map((a) => ({
      ...a,
      ...computeMaintenanceAlert(Number(a.current_engine_hours || 0), Number(a.next_service_hours || 250)),
    }))
    return NextResponse.json({ data: logsRes.rows, assets: alerts })
  } catch {
    return NextResponse.json({ error: 'Runtime tables unavailable. Run migration 006.' }, { status: 503 })
  }
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse || !user) return errorResponse!

  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = runtimeSchema.safeParse(body.data)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Valid equipment_id and reading_hours are required.' }, { status: 400 })
  }
  const d = parsed.data
  const role = String((user as { role?: string }).role || '').toLowerCase()
  const isAdmin = role === 'admin' || role === 'super_admin' || role === 'manager'

  try {
    const result = await withTransaction(async (client) => {
      const eqRes = await client.query<{
        id: string
        name: string
        current_engine_hours: string
        next_service_hours: string
      }>(
        'SELECT id, name, current_engine_hours, next_service_hours FROM equipment WHERE id = $1 FOR UPDATE',
        [d.equipment_id]
      )
      if (eqRes.rows.length === 0) return { notFound: true as const }
      const eq = eqRes.rows[0]
      const prevHours = Number(eq.current_engine_hours || 0)

      const check = validateRuntimeMeter({
        previousHours: prevHours,
        newHours: d.reading_hours,
        isAdmin,
        isCorrectionRequested: d.is_admin_correction,
        correctionReason: d.correction_reason,
      })
      if (!check.valid) return { invalid: true as const, error: check.error }

      const inserted = await client.query(
        `INSERT INTO equipment_runtime_logs (
          equipment_id, contract_id, job_id, previous_hours, reading_hours,
          hours_delta, is_admin_correction, correction_reason, recorded_by
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
        [
          d.equipment_id,
          d.contract_id || null,
          d.job_id || null,
          prevHours,
          d.reading_hours,
          check.delta,
          d.is_admin_correction,
          d.correction_reason || null,
          user.id,
        ]
      )

      await client.query(
        'UPDATE equipment SET current_engine_hours = $2, updated_at = NOW() WHERE id = $1',
        [d.equipment_id, d.reading_hours]
      )

      const alert = computeMaintenanceAlert(d.reading_hours, Number(eq.next_service_hours || 250))
      return { log: inserted.rows[0], alert, equipmentName: eq.name }
    })

    if ('notFound' in result) {
      return NextResponse.json({ error: 'Equipment not found.' }, { status: 404 })
    }
    if ('invalid' in result) {
      return NextResponse.json({ error: result.error }, { status: 400 })
    }

    return NextResponse.json({ data: result.log, alert: result.alert }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Could not record engine-hour reading.' }, { status: 500 })
  }
}
