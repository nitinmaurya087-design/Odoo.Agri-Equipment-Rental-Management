import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { query } from '@/lib/db'

const schema = z.object({
  name: z.string().min(2).max(120),
  taluka: z.string().max(100).optional().nullable(),
  district: z.string().min(2).max(100),
  state: z.string().max(100).default('Maharashtra'),
  pincode: z.string().max(12).optional().nullable(),
})

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const { rows } = await query('SELECT * FROM villages WHERE is_archived = FALSE ORDER BY name')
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
    `INSERT INTO villages (name, taluka, district, state, pincode) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [d.name, d.taluka || null, d.district, d.state, d.pincode || null]
  )
  return NextResponse.json({ data: rows[0] }, { status: 201 })
}

export async function DELETE(request: Request) {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
  await query('UPDATE villages SET is_archived = TRUE WHERE id = $1', [id])
  return NextResponse.json({ success: true })
}
