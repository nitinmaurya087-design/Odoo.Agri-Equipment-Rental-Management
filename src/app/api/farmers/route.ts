import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { generateCode } from '@/lib/utils'

const farmerCreateSchema = z.object({
  full_name: z.string().min(2).max(120),
  mobile: z.string().min(8).max(20),
  alternate_mobile: z.string().max(20).optional().nullable(),
  address: z.string().max(300).optional().nullable(),
  village_id: z.string().uuid().optional().nullable(),
  district: z.string().max(100).optional().nullable(),
  state: z.string().max(100).default('Maharashtra'),
  id_type: z.string().max(50).optional().nullable(),
  id_number: z.string().max(50).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
})

const farmerUpdateSchema = farmerCreateSchema.partial().extend({
  id: z.string().uuid(),
})

export async function GET(request: Request) {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q')?.trim()

  let query = supabase
    .from('farmers')
    .select('*, village:villages(id, name, district)')
    .eq('is_archived', false)
    .order('created_at', { ascending: false })

  if (q) {
    query = query.or(`full_name.ilike.%${q}%,mobile.ilike.%${q}%,farmer_code.ilike.%${q}%`)
  }

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function POST(request: Request) {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const parsed = farmerCreateSchema.safeParse(await request.json())
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('farmers')
    .insert({ ...parsed.data, farmer_code: generateCode('FRM') })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data }, { status: 201 })
}

export async function PATCH(request: Request) {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const parsed = farmerUpdateSchema.safeParse(await request.json())
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
  }

  const { id, ...updates } = parsed.data
  const { data, error } = await supabase.from('farmers').update(updates).eq('id', id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function DELETE(request: Request) {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })

  const { error } = await supabase.from('farmers').update({ is_archived: true }).eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
