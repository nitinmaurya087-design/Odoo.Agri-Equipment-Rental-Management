import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { query } from '@/lib/db'

const schema = z.object({
  farmer_id: z.string().uuid(),
  village_id: z.string().uuid().optional().nullable(),
  field_name: z.string().min(1).max(120),
  area: z.number().positive(),
  area_unit: z.enum(['acres', 'hectares', 'bigha', 'guntha']).default('acres'),
  crop_type: z.string().max(80).optional().nullable(),
})

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const { rows } = await query('SELECT * FROM fields WHERE is_archived = FALSE ORDER BY created_at DESC')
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
    `INSERT INTO fields (farmer_id, village_id, field_name, area, area_unit, crop_type) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [d.farmer_id, d.village_id || null, d.field_name, d.area, d.area_unit, d.crop_type || null]
  )
  return NextResponse.json({ data: rows[0] }, { status: 201 })
}

export async function DELETE(request: Request) {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
  await query('UPDATE fields SET is_archived = TRUE WHERE id = $1', [id])
  return NextResponse.json({ success: true })
}
