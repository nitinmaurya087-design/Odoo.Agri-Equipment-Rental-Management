import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth, requireRole } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { query, isDatabaseConfigured } from '@/lib/db'

const inquirySchema = z.object({
  full_name: z.string().trim().min(2, 'Please enter your full name.').max(120),
  mobile: z
    .string()
    .trim()
    .regex(/^(?:\+91[\s-]?)?[6-9]\d{9}$|^[0-9+\-\s]{10,16}$/, 'Enter a valid 10-digit Indian mobile number.'),
  village: z.string().trim().max(120).optional(),
  equipment_interest: z.string().trim().max(120).optional(),
  message: z.string().trim().max(1000).optional(),
})

const updateInquirySchema = z.object({
  id: z.string().uuid(),
  status: z.enum(['new', 'contacted', 'qualified', 'converted', 'closed']),
})

export async function GET() {
  const { errorResponse } = await requireRole(['admin', 'staff'])
  if (errorResponse) return errorResponse
  const { rows } = await query(
    `SELECT * FROM public_inquiries ORDER BY created_at DESC LIMIT 200`
  )
  return NextResponse.json({ data: rows })
}

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error: 'Inquiry service is temporarily unavailable while database configuration is being completed. Please try again shortly.',
        code: 'SERVICE_UNAVAILABLE',
      },
      { status: 503 }
    )
  }
  try {
    const body = await readJsonBody(request)
    if (!body.ok) return body.errorResponse
    const parsed = inquirySchema.safeParse(body.data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Please fill in your name and mobile number.' },
        { status: 400 }
      )
    }
    const { full_name, mobile, village, equipment_interest, message } = parsed.data

    // Basic duplicate submission guard (same mobile + equipment within 10 minutes)
    const dup = await query<{ id: string }>(
      `SELECT id FROM public_inquiries
       WHERE mobile = $1 AND COALESCE(equipment_interest, '') = COALESCE($2, '')
         AND created_at >= NOW() - INTERVAL '10 minutes'
       LIMIT 1`,
      [mobile, equipment_interest || null]
    )
    if (dup.rows.length > 0) {
      return NextResponse.json(
        { error: 'A similar inquiry was already submitted recently. Our team will contact you shortly.' },
        { status: 409 }
      )
    }

    const { rows } = await query(
      `INSERT INTO public_inquiries (full_name, mobile, village, equipment_interest, message)
       VALUES ($1,$2,$3,$4,$5)
       RETURNING id, full_name, mobile, village, equipment_interest, status, created_at`,
      [full_name, mobile, village || null, equipment_interest || null, message || null]
    )
    return NextResponse.json({ success: true, data: rows[0] }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Failed to submit inquiry' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = updateInquirySchema.safeParse(body.data)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  }
  const { rows } = await query(
    `UPDATE public_inquiries SET status = $2 WHERE id = $1 RETURNING *`,
    [parsed.data.id, parsed.data.status]
  )
  if (rows.length === 0) {
    return NextResponse.json({ error: 'Inquiry not found.' }, { status: 404 })
  }
  return NextResponse.json({ data: rows[0] })
}
