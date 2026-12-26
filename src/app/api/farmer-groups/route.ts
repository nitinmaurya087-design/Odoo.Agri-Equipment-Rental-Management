import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { generateCode } from '@/lib/utils'

const groupSchema = z.object({
  name: z.string().min(2).max(120),
  village_id: z.string().uuid().optional().nullable(),
  leader_farmer_id: z.string().uuid().optional().nullable(),
  discount_percent: z.number().min(0).max(50).default(0),
  notes: z.string().max(400).optional().nullable(),
})

export async function GET() {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const { data, error } = await supabase
    .from('farmer_groups')
    .select('*, village:villages(name), leader:farmers(full_name)')
    .eq('is_archived', false)
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function POST(request: Request) {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const parsed = groupSchema.safeParse(await request.json())
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })

  const { data, error } = await supabase
    .from('farmer_groups')
    .insert({ ...parsed.data, group_code: generateCode('GRP') })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data }, { status: 201 })
}
