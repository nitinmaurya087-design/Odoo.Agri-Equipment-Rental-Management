import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { query, withTransaction } from '@/lib/db'
import { generateCode } from '@/lib/utils'
import { createInAppNotification } from '@/lib/notifications'

const bookingSchema = z.object({
  farmer_id: z.string().uuid(),
  field_id: z.string().uuid().optional().nullable(),
  equipment_id: z.string().uuid(),
  start_datetime: z.string().min(1),
  end_datetime: z.string().min(1),
  area_to_cover: z.number().min(0).default(0),
  area_unit: z.string().default('acres'),
  rental_charge: z.number().min(0),
  discount: z.number().min(0).default(0),
  additional_charges: z.number().min(0).default(0),
  advance_paid: z.number().min(0).default(0),
  notes: z.string().optional().nullable(),
})

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const { rows } = await query(
    `SELECT b.*, f.full_name AS farmer_name, e.name AS equipment_name
     FROM bookings b
     LEFT JOIN farmers f ON f.id = b.farmer_id
     LEFT JOIN equipment e ON e.id = b.equipment_id
     ORDER BY b.created_at DESC`
  )
  return NextResponse.json({ data: rows })
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse || !user) return errorResponse!
  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = bookingSchema.safeParse(body.data)
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  const d = parsed.data
  const start = new Date(d.start_datetime)
  const end = new Date(d.end_datetime)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    return NextResponse.json({ error: 'End date/time must be after start date/time.' }, { status: 400 })
  }

  const durationHours = Math.max(1, Math.round(((end.getTime() - start.getTime()) / 3600000) * 100) / 100)
  const totalAmount = Math.max(0, d.rental_charge - d.discount + d.additional_charges)
  if (d.advance_paid > totalAmount + 0.01) {
    return NextResponse.json({ error: 'Advance paid cannot exceed total booking amount.' }, { status: 400 })
  }
  const balanceAmount = Math.max(0, totalAmount - d.advance_paid)
  const paymentStatus = d.advance_paid <= 0 ? 'unpaid' : balanceAmount === 0 ? 'paid' : 'partial'
  const code = generateCode('BK')

  try {
    const result = await withTransaction(async (client) => {
      // Lock the equipment row to prevent concurrent double-booking race conditions
      const eqRes = await client.query<{ id: string; name: string; status: string }>(
        'SELECT id, name, status FROM equipment WHERE id = $1 FOR UPDATE',
        [d.equipment_id]
      )
      if (eqRes.rows.length === 0) {
        return { status: 404 as const, error: 'Equipment not found.' }
      }
      if (['maintenance', 'breakdown', 'archived'].includes(eqRes.rows[0].status)) {
        return { status: 409 as const, error: `${eqRes.rows[0].name} is currently ${eqRes.rows[0].status}.` }
      }

      const conflictRes = await client.query<{ booking_code: string }>(
        `SELECT booking_code FROM bookings
         WHERE equipment_id = $1
           AND status IN ('pending','approved','ongoing')
           AND start_datetime < $3
           AND end_datetime > $2
         LIMIT 1`,
        [d.equipment_id, start.toISOString(), end.toISOString()]
      )
      if (conflictRes.rows.length > 0) {
        return { status: 409 as const, error: `Equipment already booked (${conflictRes.rows[0].booking_code}).` }
      }

      const inserted = await client.query(
        `INSERT INTO bookings (booking_code, farmer_id, field_id, equipment_id, start_datetime, end_datetime, duration_hours, area_to_cover, area_unit, rental_charge, discount, additional_charges, total_amount, advance_paid, balance_amount, status, payment_status, notes, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,'pending',$16,$17,$18) RETURNING *`,
        [code, d.farmer_id, d.field_id || null, d.equipment_id, start.toISOString(), end.toISOString(), durationHours, d.area_to_cover, d.area_unit, d.rental_charge, d.discount, d.additional_charges, totalAmount, d.advance_paid, balanceAmount, paymentStatus, d.notes || null, user.id]
      )
      return { status: 201 as const, data: inserted.rows[0], equipmentName: eqRes.rows[0].name }
    })

    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status })
    }

    await createInAppNotification({
      title: `New Booking ${code}`,
      message: `Booking created for ${result.equipmentName}.`,
      type: 'booking',
      link: '/bookings',
      farmer_id: d.farmer_id,
      booking_id: result.data.id as string,
      equipment_id: d.equipment_id,
    })
    return NextResponse.json({ data: result.data }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Failed to create booking.' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = z
    .object({
      id: z.string().uuid(),
      status: z.enum(['pending', 'approved', 'rejected', 'cancelled', 'ongoing', 'completed']),
    })
    .safeParse(body.data)
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  const { rows } = await query(
    'UPDATE bookings SET status = $2, updated_at = NOW() WHERE id = $1 RETURNING *',
    [parsed.data.id, parsed.data.status]
  )
  if (rows.length === 0) {
    return NextResponse.json({ error: 'Booking not found.' }, { status: 404 })
  }
  return NextResponse.json({ data: rows[0] })
}
