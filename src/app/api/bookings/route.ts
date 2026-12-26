import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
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

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const parsed = bookingSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const data = parsed.data
    const start = new Date(data.start_datetime)
    const end = new Date(data.end_datetime)

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      return NextResponse.json(
        { error: 'End date/time must be after start date/time.' },
        { status: 400 }
      )
    }

    // Check equipment status
    const { data: eq, error: eqErr } = await supabase
      .from('equipment')
      .select('id, status, name')
      .eq('id', data.equipment_id)
      .single()

    if (eqErr || !eq) {
      return NextResponse.json({ error: 'Equipment not found.' }, { status: 404 })
    }

    if (['maintenance', 'breakdown', 'archived'].includes(eq.status)) {
      return NextResponse.json(
        { error: `${eq.name} is currently ${eq.status} and cannot be booked.` },
        { status: 409 }
      )
    }

    // Check overlapping bookings for the same equipment
    const { data: conflicts } = await supabase
      .from('bookings')
      .select('id, booking_code')
      .eq('equipment_id', data.equipment_id)
      .in('status', ['pending', 'approved', 'ongoing'])
      .lt('start_datetime', end.toISOString())
      .gt('end_datetime', start.toISOString())

    if (conflicts && conflicts.length > 0) {
      return NextResponse.json(
        {
          error: `Equipment is already booked during this time (${conflicts[0].booking_code}).`,
        },
        { status: 409 }
      )
    }

    const durationHours = Math.max(
      1,
      Math.round(((end.getTime() - start.getTime()) / (1000 * 60 * 60)) * 100) / 100
    )

    const totalAmount = Math.max(
      0,
      data.rental_charge - data.discount + data.additional_charges
    )
    const balanceAmount = Math.max(0, totalAmount - data.advance_paid)
    const paymentStatus =
      data.advance_paid <= 0 ? 'unpaid' : balanceAmount === 0 ? 'paid' : 'partial'

    const { data: created, error: insertErr } = await supabase
      .from('bookings')
      .insert({
        booking_code: generateCode('BK'),
        farmer_id: data.farmer_id,
        field_id: data.field_id || null,
        equipment_id: data.equipment_id,
        start_datetime: start.toISOString(),
        end_datetime: end.toISOString(),
        duration_hours: durationHours,
        area_to_cover: data.area_to_cover,
        area_unit: data.area_unit,
        rental_charge: data.rental_charge,
        discount: data.discount,
        additional_charges: data.additional_charges,
        total_amount: totalAmount,
        advance_paid: data.advance_paid,
        balance_amount: balanceAmount,
        status: 'pending',
        payment_status: paymentStatus,
        notes: data.notes || null,
        created_by: user.id,
      })
      .select()
      .single()

    if (insertErr) {
      return NextResponse.json({ error: insertErr.message }, { status: 500 })
    }

    await createInAppNotification(supabase, {
      title: `New Booking ${created.booking_code}`,
      message: `Booking created for ${eq.name} (${formatDateSafe(start)}).`,
      type: 'booking',
      priority: 'medium',
      link: '/bookings',
      farmer_id: data.farmer_id,
      booking_id: created.id,
      equipment_id: data.equipment_id,
    })

    return NextResponse.json({ data: created }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

function formatDateSafe(d: Date) {
  return d.toLocaleDateString('en-IN')
}

export async function GET() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabase
    .from('bookings')
    .select('*, farmer:farmers(full_name, mobile), equipment:equipment(name, equipment_code)')
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function PATCH(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const patchSchema = z.object({
    id: z.string().uuid(),
    status: z.enum(['pending', 'approved', 'rejected', 'cancelled', 'ongoing', 'completed']),
  })
  const parsed = patchSchema.safeParse(await request.json())
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })

  const { data, error } = await supabase
    .from('bookings')
    .update({ status: parsed.data.status })
    .eq('id', parsed.data.id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  await createInAppNotification(supabase, {
    title: `Booking ${data.booking_code} Updated`,
    message: `Booking status changed to ${parsed.data.status}.`,
    type: 'booking',
    priority: 'medium',
    link: '/bookings',
    farmer_id: data.farmer_id,
    booking_id: data.id,
    equipment_id: data.equipment_id,
  })

  return NextResponse.json({ data })
}
