import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { generateCode } from '@/lib/utils'

const toolSchema = z.object({
  name: z.string().min(2).max(120),
  category: z.string().min(2).max(80),
  total_quantity: z.number().int().min(1),
  daily_rate: z.number().min(0),
  deposit_amount: z.number().min(0).default(0),
  condition: z.enum(['excellent', 'good', 'fair', 'damaged', 'maintenance']).default('good'),
  description: z.string().max(400).optional().nullable(),
})

export async function GET() {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const [toolsRes, rentalsRes] = await Promise.all([
    supabase.from('small_tools').select('*').eq('status', 'active').order('name'),
    supabase.from('tool_rentals').select('*, tool:small_tools(name), farmer:farmers(full_name)').order('created_at', { ascending: false }),
  ])

  if (toolsRes.error) return NextResponse.json({ error: toolsRes.error.message }, { status: 500 })
  return NextResponse.json({ tools: toolsRes.data, rentals: rentalsRes.data || [] })
}

export async function POST(request: Request) {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const parsed = toolSchema.safeParse(await request.json())
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })

  const { data, error } = await supabase
    .from('small_tools')
    .insert({
      ...parsed.data,
      tool_code: generateCode('TL'),
      available_quantity: parsed.data.total_quantity,
      status: 'active',
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data }, { status: 201 })
}

export async function PATCH(request: Request) {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const parsed = toolSchema.partial().extend({ id: z.string().uuid() }).safeParse(await request.json())
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })

  const { id, ...updates } = parsed.data
  const { data, error } = await supabase.from('small_tools').update(updates).eq('id', id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}
