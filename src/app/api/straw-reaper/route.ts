import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { query } from '@/lib/db'

const createFollowupSchema = z.object({
  farmer_id: z.string().uuid(),
  last_booking_id: z.string().uuid().optional().nullable(),
  last_booking_date: z.string().optional().nullable(),
  next_follow_up_date: z.string().optional().nullable(),
  outcome_notes: z.string().max(1000).optional().nullable(),
})

const patchFollowupSchema = z.object({
  id: z.string().uuid(),
  follow_up_status: z.enum(['pending', 'contacted', 'booked', 'declined']),
  next_follow_up_date: z.string().optional().nullable(),
  outcome_notes: z.string().max(1000).optional().nullable(),
})

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  try {
    const { rows } = await query(
      `SELECT sr.*, f.full_name AS farmer_name, f.mobile AS farmer_mobile
       FROM straw_reaper_followups sr
       LEFT JOIN farmers f ON f.id = sr.farmer_id
       ORDER BY sr.created_at DESC LIMIT 100`
    )
    return NextResponse.json({ data: rows })
  } catch {
    return NextResponse.json({ error: 'Straw Reaper follow-ups unavailable.' }, { status: 503 })
  }
}

export async function POST(request: Request) {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = createFollowupSchema.safeParse(body.data)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Valid farmer_id is required.' }, { status: 400 })
  }
  const d = parsed.data

  try {
    const { rows } = await query(
      `INSERT INTO straw_reaper_followups (
         farmer_id, last_booking_id, last_booking_date, follow_up_status, next_follow_up_date, outcome_notes
       ) VALUES ($1,$2,$3,'pending',$4,$5)
       ON CONFLICT (farmer_id, last_booking_id) DO UPDATE
         SET updated_at = NOW()
       RETURNING *`,
      [
        d.farmer_id,
        d.last_booking_id || null,
        d.last_booking_date || null,
        d.next_follow_up_date || null,
        d.outcome_notes || null,
      ]
    )
    return NextResponse.json({ data: rows[0] }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Could not create Straw Reaper follow-up.' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = patchFollowupSchema.safeParse(body.data)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Valid id and follow_up_status are required.' }, { status: 400 })
  }
  const d = parsed.data

  try {
    const { rows } = await query(
      `UPDATE straw_reaper_followups
       SET follow_up_status = $2,
           next_follow_up_date = COALESCE($3, next_follow_up_date),
           outcome_notes = COALESCE($4, outcome_notes),
           updated_at = NOW()
       WHERE id = $1 RETURNING *`,
      [d.id, d.follow_up_status, d.next_follow_up_date ?? null, d.outcome_notes ?? null]
    )
    if (rows.length === 0) {
      return NextResponse.json({ error: 'Follow-up not found.' }, { status: 404 })
    }
    return NextResponse.json({ data: rows[0] })
  } catch {
    return NextResponse.json({ error: 'Could not update Straw Reaper follow-up.' }, { status: 500 })
  }
}
