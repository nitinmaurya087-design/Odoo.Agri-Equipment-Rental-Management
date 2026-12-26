import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { query } from '@/lib/db'
import { generateCode } from '@/lib/utils'

const schema = z.object({
  caller_name: z.string().min(2).max(120),
  mobile: z.string().min(8).max(20),
  source: z.enum(['call', 'missed_call', 'whatsapp', 'walk_in', 'web', 'other']).default('call'),
  equipment_interest: z.string().optional().nullable(),
  follow_up_date: z.string().optional().nullable(),
})

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const { rows } = await query('SELECT * FROM enquiries ORDER BY created_at DESC')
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
    `INSERT INTO enquiries (enquiry_code, caller_name, mobile, source, equipment_interest, follow_up_date) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [generateCode('ENQ'), d.caller_name, d.mobile, d.source, d.equipment_interest || null, d.follow_up_date || null]
  )
  return NextResponse.json({ data: rows[0] }, { status: 201 })
}
