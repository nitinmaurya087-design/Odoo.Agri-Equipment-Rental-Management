import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { query } from '@/lib/db'
import { generateCode } from '@/lib/utils'

const schema = z.object({
  full_name: z.string().min(2).max(120),
  mobile: z.string().min(8).max(20),
  experience_years: z.number().int().min(0).default(0),
})

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const { rows } = await query('SELECT * FROM operators WHERE is_archived = FALSE ORDER BY created_at DESC')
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
    `INSERT INTO operators (operator_code, full_name, mobile, experience_years) VALUES ($1,$2,$3,$4) RETURNING *`,
    [generateCode('OPR'), d.full_name, d.mobile, d.experience_years]
  )
  return NextResponse.json({ data: rows[0] }, { status: 201 })
}

export async function DELETE(request: Request) {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
  await query("UPDATE operators SET is_archived = TRUE, status = 'inactive' WHERE id = $1", [id])
  return NextResponse.json({ success: true })
}
