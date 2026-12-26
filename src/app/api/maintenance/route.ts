import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { query } from '@/lib/db'
import { createInAppNotification } from '@/lib/notifications'

const schema = z.object({
  kind: z.enum(['maintenance', 'breakdown']),
  equipment_id: z.string().uuid(),
  service_type: z.string().optional(),
  labour_cost: z.number().min(0).optional(),
  spare_parts_cost: z.number().min(0).optional(),
  severity: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  issue_description: z.string().optional(),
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
  const parsed = schema.safeParse(await request.json())
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  const d = parsed.data
  if (d.kind === 'breakdown') {
    const { rows } = await query(
      `INSERT INTO breakdown_reports (equipment_id, severity, issue_description, repair_status) VALUES ($1,$2,$3,'reported') RETURNING *`,
      [d.equipment_id, d.severity || 'high', d.issue_description || 'Equipment breakdown reported']
    )
    await query("UPDATE equipment SET status = 'breakdown' WHERE id = $1", [d.equipment_id])
    await createInAppNotification({ title: 'Equipment Breakdown Alert', message: d.issue_description || 'Breakdown reported.', type: 'breakdown', priority: 'high', link: '/maintenance', equipment_id: d.equipment_id })
    return NextResponse.json({ data: rows[0] }, { status: 201 })
  }
  const labour = d.labour_cost || 0
  const parts = d.spare_parts_cost || 0
  const { rows } = await query(
    `INSERT INTO maintenance_records (equipment_id, service_type, labour_cost, spare_parts_cost, total_cost, status) VALUES ($1,$2,$3,$4,$5,'completed') RETURNING *`,
    [d.equipment_id, d.service_type || 'Routine Service', labour, parts, labour + parts]
  )
  return NextResponse.json({ data: rows[0] }, { status: 201 })
}
