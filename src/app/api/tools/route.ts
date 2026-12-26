import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { query } from '@/lib/db'
import { generateCode } from '@/lib/utils'

const schema = z.object({
  name: z.string().min(2).max(120),
  category: z.string().min(2).max(80),
  total_quantity: z.number().int().min(1),
  daily_rate: z.number().min(0),
  deposit_amount: z.number().min(0).default(1000),
})

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const [tools, rentals] = await Promise.all([
    query("SELECT * FROM small_tools WHERE status = 'active' ORDER BY name"),
    query('SELECT * FROM tool_rentals ORDER BY created_at DESC'),
  ])
  return NextResponse.json({ tools: tools.rows, rentals: rentals.rows })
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
    `INSERT INTO small_tools (tool_code, name, category, total_quantity, available_quantity, daily_rate, deposit_amount, condition, status)
     VALUES ($1,$2,$3,$4,$4,$5,$6,'good','active') RETURNING *`,
    [generateCode('TL'), d.name, d.category, d.total_quantity, d.daily_rate, d.deposit_amount]
  )
  return NextResponse.json({ data: rows[0] }, { status: 201 })
}
