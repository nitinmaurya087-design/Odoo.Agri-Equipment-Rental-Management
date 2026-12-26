import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { generateCode } from '@/lib/utils'

const jobSchema = z.object({
  booking_id: z.string().uuid().optional().nullable(),
  farmer_id: z.string().uuid(),
  field_id: z.string().uuid().optional().nullable(),
  equipment_id: z.string().uuid(),
  operator_id: z.string().uuid().optional().nullable(),
  job_date: z.string().min(1),
  work_type: z.string().min(2).max(120),
  area_covered: z.number().min(0).default(0),
  area_unit: z.string().default('acres'),
  operating_hours: z.number().min(0).default(0),
  status: z.enum(['scheduled', 'in_progress', 'completed', 'delayed', 'cancelled']).default('scheduled'),
  charges: z.number().min(0).default(0),
  additional_expenses: z.number().min(0).default(0),
  notes: z.string().max(500).optional().nullable(),
})

export async function GET() {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const { data, error } = await supabase
    .from('jobs')
    .select('*, farmer:farmers(full_name), equipment:equipment(name), operator:operators(full_name)')
    .order('job_date', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function POST(request: Request) {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const parsed = jobSchema.safeParse(await request.json())
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })

  const { data, error } = await supabase
    .from('jobs')
    .insert({ ...parsed.data, job_code: generateCode('JOB') })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data }, { status: 201 })
}

export async function PATCH(request: Request) {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const parsed = jobSchema.partial().extend({ id: z.string().uuid() }).safeParse(await request.json())
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })

  const { id, ...updates } = parsed.data
  const { data, error } = await supabase.from('jobs').update(updates).eq('id', id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}
