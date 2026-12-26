import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { generateCode } from '@/lib/utils'

const fuelSchema = z.object({
  equipment_id: z.string().uuid(),
  job_id: z.string().uuid().optional().nullable(),
  quantity_litres: z.number().positive(),
  total_cost: z.number().positive(),
  purchase_date: z.string().min(1),
  hour_meter_reading: z.number().min(0).optional().nullable(),
  supplier_name: z.string().max(120).optional().nullable(),
  payment_method: z.enum(['cash', 'upi', 'bank_transfer', 'credit']).default('cash'),
  notes: z.string().max(400).optional().nullable(),
})

export async function GET() {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const { data, error } = await supabase
    .from('fuel_entries')
    .select('*, equipment:equipment(id, name, equipment_code), job:jobs(id, job_code, work_type, operating_hours)')
    .eq('is_archived', false)
    .order('purchase_date', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function POST(request: Request) {
  const { supabase, user, errorResponse } = await requireAuth()
  if (errorResponse || !user) return errorResponse!

  const parsed = fuelSchema.safeParse(await request.json())
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })

  const { data, error } = await supabase
    .from('fuel_entries')
    .insert({ ...parsed.data, entry_code: generateCode('FUL'), created_by: user.id })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data }, { status: 201 })
}

export async function DELETE(request: Request) {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })

  const { error } = await supabase.from('fuel_entries').update({ is_archived: true }).eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
