import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { query } from '@/lib/db'

const schema = z.object({
  booking_id: z.string().uuid(),
  equipment_id: z.string().uuid(),
  operator_id: z.string().uuid().optional().nullable(),
  start_datetime: z.string().min(1),
  end_datetime: z.string().min(1),
  notes: z.string().optional().nullable(),
})

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const { rows } = await query('SELECT * FROM booking_allocations ORDER BY start_datetime ASC')
  return NextResponse.json({ data: rows })
}

export async function POST(request: Request) {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = schema.safeParse(body.data)
  if (!parsed.success) return NextResponse.json({ error: 'Invalid allocation data' }, { status: 400 })
  const d = parsed.data
  const start = new Date(d.start_datetime)
  const end = new Date(d.end_datetime)
  if (end <= start) return NextResponse.json({ error: 'End time must be after start time' }, { status: 400 })

  const eqConflict = await query(`SELECT id FROM booking_allocations WHERE equipment_id = $1 AND status IN ('scheduled','active') AND start_datetime < $3 AND end_datetime > $2 LIMIT 1`, [d.equipment_id, start.toISOString(), end.toISOString()])
  if (eqConflict.rows.length > 0) return NextResponse.json({ error: 'Equipment already allocated in this slot.' }, { status: 409 })

  if (d.operator_id) {
    const opConflict = await query(`SELECT id FROM booking_allocations WHERE operator_id = $1 AND status IN ('scheduled','active') AND start_datetime < $3 AND end_datetime > $2 LIMIT 1`, [d.operator_id, start.toISOString(), end.toISOString()])
    if (opConflict.rows.length > 0) return NextResponse.json({ error: 'Operator already assigned in this slot.' }, { status: 409 })
  }

  const { rows } = await query(
    `INSERT INTO booking_allocations (booking_id, equipment_id, operator_id, start_datetime, end_datetime, status, notes)
     VALUES ($1,$2,$3,$4,$5,'scheduled',$6) RETURNING *`,
    [d.booking_id, d.equipment_id, d.operator_id || null, start.toISOString(), end.toISOString(), d.notes || null]
  )
  return NextResponse.json({ data: rows[0] }, { status: 201 })
}
