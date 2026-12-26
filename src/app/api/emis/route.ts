import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { query } from '@/lib/db'

const schema = z.object({
  equipment_id: z.string().uuid(),
  lender_name: z.string().min(2).max(120),
  emi_amount: z.number().positive(),
  due_date: z.string().min(1),
})

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const { rows } = await query('SELECT * FROM tractor_emis ORDER BY due_date ASC')
  return NextResponse.json({ data: rows })
}

export async function POST(request: Request) {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = schema.safeParse(body.data)
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  const d = parsed.data
  const { rows } = await query(
    `INSERT INTO tractor_emis (equipment_id, lender_name, emi_amount, due_date) VALUES ($1,$2,$3,$4) RETURNING *`,
    [d.equipment_id, d.lender_name, d.emi_amount, d.due_date]
  )
  return NextResponse.json({ data: rows[0] }, { status: 201 })
}
