import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { generateCode } from '@/lib/utils'

const equipmentSchema = z.object({
  name: z.string().min(2).max(120),
  category: z.enum(['tractor', 'rotavator', 'cultivator', 'seed_drill', 'harvester', 'thresher', 'sprayer', 'plough', 'other']),
  brand: z.string().max(80).optional().nullable(),
  model: z.string().max(80).optional().nullable(),
  registration_number: z.string().max(50).optional().nullable(),
  hourly_rate: z.number().min(0).default(0),
  daily_rate: z.number().min(0).default(0),
  per_acre_rate: z.number().min(0).optional().nullable(),
  status: z.enum(['available', 'rented', 'maintenance', 'breakdown', 'archived']).default('available'),
  location: z.string().max(120).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
})

export async function GET() {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const { data, error } = await supabase
    .from('equipment')
    .select('*')
    .eq('is_archived', false)
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function POST(request: Request) {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const parsed = equipmentSchema.safeParse(await request.json())
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('equipment')
    .insert({ ...parsed.data, equipment_code: generateCode('EQP') })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data }, { status: 201 })
}

export async function PATCH(request: Request) {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const parsed = equipmentSchema.partial().extend({ id: z.string().uuid() }).safeParse(await request.json())
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })

  const { id, ...updates } = parsed.data
  const { data, error } = await supabase.from('equipment').update(updates).eq('id', id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function DELETE(request: Request) {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })

  const { error } = await supabase.from('equipment').update({ is_archived: true, status: 'archived' }).eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
