import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { query } from '@/lib/db'
import { generateCode } from '@/lib/utils'

const farmerSchema = z.object({
  full_name: z.string().min(2).max(120),
  mobile: z.string().min(8).max(20),
  alternate_mobile: z.string().max(20).optional().nullable(),
  address: z.string().max(300).optional().nullable(),
  village_id: z.string().uuid().optional().nullable(),
  district: z.string().max(100).optional().nullable(),
  state: z.string().max(100).default('Maharashtra'),
  id_type: z.string().max(50).optional().nullable(),
  id_number: z.string().max(50).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
})

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  try {
    const { rows } = await query(
      `SELECT f.*, v.name AS village_name FROM farmers f LEFT JOIN villages v ON v.id = f.village_id WHERE f.is_archived = FALSE ORDER BY f.created_at DESC`
    )
    return NextResponse.json({ data: rows })
  } catch {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 })
  }
}

export async function POST(request: Request) {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = farmerSchema.safeParse(body.data)
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  const d = parsed.data
  const { rows } = await query(
    `INSERT INTO farmers (farmer_code, full_name, mobile, alternate_mobile, address, village_id, district, state, id_type, id_number, notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
    [generateCode('FRM'), d.full_name, d.mobile, d.alternate_mobile || null, d.address || null, d.village_id || null, d.district || null, d.state, d.id_type || null, d.id_number || null, d.notes || null]
  )
  return NextResponse.json({ data: rows[0] }, { status: 201 })
}

export async function PATCH(request: Request) {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = farmerSchema.partial().extend({ id: z.string().uuid() }).safeParse(body.data)
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  const { id, full_name, mobile, district, address, notes } = parsed.data
  const { rows } = await query(
    `UPDATE farmers SET full_name = COALESCE($2, full_name), mobile = COALESCE($3, mobile), district = COALESCE($4, district), address = COALESCE($5, address), notes = COALESCE($6, notes), updated_at = NOW() WHERE id = $1 RETURNING *`,
    [id, full_name ?? null, mobile ?? null, district ?? null, address ?? null, notes ?? null]
  )
  return NextResponse.json({ data: rows[0] })
}

export async function DELETE(request: Request) {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
  await query('UPDATE farmers SET is_archived = TRUE WHERE id = $1', [id])
  return NextResponse.json({ success: true })
}
