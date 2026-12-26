import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { query } from '@/lib/db'
import { generateCode } from '@/lib/utils'

const schema = z.object({
  name: z.string().min(2).max(120),
  category: z.enum(['tractor', 'rotavator', 'cultivator', 'seed_drill', 'harvester', 'thresher', 'sprayer', 'plough', 'other']),
  brand: z.string().max(80).optional().nullable(),
  hourly_rate: z.number().min(0).default(0),
  daily_rate: z.number().min(0).default(0),
  per_acre_rate: z.number().min(0).optional().nullable(),
})

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const { rows } = await query('SELECT * FROM equipment WHERE is_archived = FALSE ORDER BY created_at DESC')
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
    `INSERT INTO equipment (equipment_code, name, category, brand, hourly_rate, daily_rate, per_acre_rate)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [generateCode('EQP'), d.name, d.category, d.brand || null, d.hourly_rate, d.daily_rate, d.per_acre_rate ?? 0]
  )
  return NextResponse.json({ data: rows[0] }, { status: 201 })
}

export async function DELETE(request: Request) {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
  await query("UPDATE equipment SET is_archived = TRUE, status = 'archived' WHERE id = $1", [id])
  return NextResponse.json({ success: true })
}
