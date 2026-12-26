import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { generateCode } from '@/lib/utils'

const enquirySchema = z.object({
  farmer_id: z.string().uuid().optional().nullable(),
  caller_name: z.string().min(2).max(120),
  mobile: z.string().min(8).max(20),
  village_id: z.string().uuid().optional().nullable(),
  source: z.enum(['call', 'missed_call', 'whatsapp', 'walk_in', 'web', 'other']).default('call'),
  equipment_interest: z.string().max(120).optional().nullable(),
  crop_type: z.string().max(80).optional().nullable(),
  area_acres: z.number().min(0).optional().nullable(),
  follow_up_date: z.string().optional().nullable(),
  status: z.enum(['new', 'follow_up', 'converted', 'closed']).default('new'),
  notes: z.string().max(500).optional().nullable(),
})

export async function GET() {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const { data, error } = await supabase
    .from('enquiries')
    .select('*, village:villages(name)')
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function POST(request: Request) {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const parsed = enquirySchema.safeParse(await request.json())
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })

  const { data, error } = await supabase
    .from('enquiries')
    .insert({ ...parsed.data, enquiry_code: generateCode('ENQ') })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data }, { status: 201 })
}

export async function PATCH(request: Request) {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const parsed = enquirySchema.partial().extend({ id: z.string().uuid() }).safeParse(await request.json())
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })

  const { id, ...updates } = parsed.data
  const { data, error } = await supabase.from('enquiries').update(updates).eq('id', id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}
