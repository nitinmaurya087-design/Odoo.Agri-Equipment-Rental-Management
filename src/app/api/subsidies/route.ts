import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { generateCode } from '@/lib/utils'

const subsidySchema = z.object({
  equipment_id: z.string().uuid().optional().nullable(),
  machine_name: z.string().min(2).max(120),
  brand: z.string().max(80).optional().nullable(),
  model: z.string().max(80).optional().nullable(),
  dealer_name: z.string().max(120).optional().nullable(),
  purchase_date: z.string().optional().nullable(),
  purchase_price: z.number().min(0),
  eligible_amount: z.number().min(0).optional(),
  subsidy_percentage: z.number().min(0).max(100).default(40),
  approved_amount: z.number().min(0).optional(),
  received_amount: z.number().min(0).optional(),
  status: z
    .enum([
      'draft',
      'documents_pending',
      'ready_to_submit',
      'submitted',
      'under_review',
      'additional_documents_required',
      'approved',
      'rejected',
      'amount_received',
    ])
    .default('draft'),
  remarks: z.string().max(500).optional().nullable(),
})

export async function GET() {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const { data, error } = await supabase
    .from('subsidy_applications')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function POST(request: Request) {
  const { supabase, user, errorResponse } = await requireAuth()
  if (errorResponse || !user) return errorResponse!

  const parsed = subsidySchema.safeParse(await request.json())
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })

  const { data, error } = await supabase
    .from('subsidy_applications')
    .insert({
      ...parsed.data,
      eligible_amount: parsed.data.eligible_amount ?? parsed.data.purchase_price,
      application_code: generateCode('SUB'),
      created_by: user.id,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data }, { status: 201 })
}

export async function PATCH(request: Request) {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const parsed = subsidySchema.partial().extend({ id: z.string().uuid() }).safeParse(await request.json())
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })

  const { id, ...updates } = parsed.data
  const { data, error } = await supabase.from('subsidy_applications').update(updates).eq('id', id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}
