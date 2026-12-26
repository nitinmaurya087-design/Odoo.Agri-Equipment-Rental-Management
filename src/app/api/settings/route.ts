import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { query } from '@/lib/db'

const schema = z.object({
  business_name: z.string().min(2).max(120),
  contact_phone: z.string().max(30).optional().nullable(),
  contact_email: z.string().email().optional().or(z.literal('')).nullable(),
  address: z.string().max(300).optional().nullable(),
  tax_enabled: z.boolean().default(false),
  tax_rate: z.number().min(0).max(100).default(0),
  default_hourly_rate: z.number().min(0).default(1000),
  default_daily_rate: z.number().min(0).default(300),
})

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const { rows } = await query('SELECT * FROM business_settings ORDER BY created_at ASC LIMIT 1')
  return NextResponse.json({ data: rows[0] || null })
}

export async function PUT(request: Request) {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse || !user) return errorResponse!
  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = schema.safeParse(body.data)
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  const d = parsed.data
  const { rows } = await query(
    `UPDATE business_settings SET business_name = $1, contact_phone = $2, contact_email = $3, address = $4, tax_enabled = $5, tax_rate = $6, default_hourly_rate = $7, default_daily_rate = $8, updated_by = $9, updated_at = NOW() RETURNING *`,
    [d.business_name, d.contact_phone || null, d.contact_email || null, d.address || null, d.tax_enabled, d.tax_rate, d.default_hourly_rate, d.default_daily_rate, user.id]
  )
  return NextResponse.json({ data: rows[0] })
}
