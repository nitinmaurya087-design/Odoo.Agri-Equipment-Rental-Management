import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

const allocationSchema = z.object({
  booking_id: z.string().uuid(),
  equipment_id: z.string().uuid(),
  operator_id: z.string().uuid().optional().nullable(),
  start_datetime: z.string().min(1),
  end_datetime: z.string().min(1),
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
    const parsed = allocationSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid allocation data' }, { status: 400 })
    }

    const data = parsed.data
    const start = new Date(data.start_datetime)
    const end = new Date(data.end_datetime)

    if (end <= start) {
      return NextResponse.json({ error: 'End time must be after start time' }, { status: 400 })
    }

    // Check equipment overlap
    const { data: eqConflicts } = await supabase
      .from('booking_allocations')
      .select('id')
      .eq('equipment_id', data.equipment_id)
      .in('status', ['scheduled', 'active'])
      .lt('start_datetime', end.toISOString())
      .gt('end_datetime', start.toISOString())

    if (eqConflicts && eqConflicts.length > 0) {
      return NextResponse.json(
        { error: 'Equipment is already allocated during this time slot.' },
        { status: 409 }
      )
    }

    // Check operator overlap
    if (data.operator_id) {
      const { data: opConflicts } = await supabase
        .from('booking_allocations')
        .select('id')
        .eq('operator_id', data.operator_id)
        .in('status', ['scheduled', 'active'])
        .lt('start_datetime', end.toISOString())
        .gt('end_datetime', start.toISOString())

      if (opConflicts && opConflicts.length > 0) {
        return NextResponse.json(
          { error: 'Selected operator is already assigned during this time slot.' },
          { status: 409 }
        )
      }
    }

    const { data: created, error } = await supabase
      .from('booking_allocations')
      .insert({
        booking_id: data.booking_id,
        equipment_id: data.equipment_id,
        operator_id: data.operator_id || null,
        start_datetime: start.toISOString(),
        end_datetime: end.toISOString(),
        status: 'scheduled',
        notes: data.notes || null,
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data: created }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
