import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { query } from '@/lib/db'
import { generateCode } from '@/lib/utils'

const schema = z.object({
  equipment_id: z.string().uuid(),
  job_id: z.string().uuid().optional().nullable(),
  quantity_litres: z.number().positive(),
  total_cost: z.number().positive(),
  purchase_date: z.string().min(1),
  hour_meter_reading: z.number().min(0).optional().nullable(),
  supplier_name: z.string().max(120).optional().nullable(),
  payment_method: z.enum(['cash', 'upi', 'bank_transfer', 'credit']).default('cash'),
})

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const { rows } = await query('SELECT * FROM fuel_entries WHERE is_archived = FALSE ORDER BY purchase_date DESC')
  return NextResponse.json({ data: rows })
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse || !user) return errorResponse!
  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = schema.safeParse(body.data)
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  const d = parsed.data
  const { rows } = await query(
    `INSERT INTO fuel_entries (entry_code, equipment_id, job_id, quantity_litres, total_cost, purchase_date, hour_meter_reading, supplier_name, payment_method, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
    [generateCode('FUL'), d.equipment_id, d.job_id || null, d.quantity_litres, d.total_cost, d.purchase_date, d.hour_meter_reading ?? null, d.supplier_name || null, d.payment_method, user.id]
  )
  return NextResponse.json({ data: rows[0] }, { status: 201 })
}

export async function DELETE(request: Request) {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
  await query('UPDATE fuel_entries SET is_archived = TRUE WHERE id = $1', [id])
  return NextResponse.json({ success: true })
}
