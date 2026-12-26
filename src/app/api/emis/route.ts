import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'

const emiSchema = z.object({
  equipment_id: z.string().uuid(),
  lender_name: z.string().min(2).max(120),
  loan_account_ref: z.string().max(80).optional().nullable(),
  emi_amount: z.number().positive(),
  due_date: z.string().min(1),
  paid_date: z.string().optional().nullable(),
  status: z.enum(['pending', 'paid', 'overdue']).default('pending'),
  notes: z.string().max(400).optional().nullable(),
})

export async function GET() {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const { data, error } = await supabase
    .from('tractor_emis')
    .select('*, equipment:equipment(name)')
    .order('due_date', { ascending: true })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function POST(request: Request) {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const parsed = emiSchema.safeParse(await request.json())
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })

  const { data, error } = await supabase.from('tractor_emis').insert(parsed.data).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data }, { status: 201 })
}

export async function PATCH(request: Request) {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const parsed = emiSchema.partial().extend({ id: z.string().uuid() }).safeParse(await request.json())
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })

  const { id, ...updates } = parsed.data
  const { data, error } = await supabase.from('tractor_emis').update(updates).eq('id', id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}
