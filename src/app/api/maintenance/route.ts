import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { createInAppNotification } from '@/lib/notifications'

const maintSchema = z.object({
  kind: z.enum(['maintenance', 'breakdown']),
  equipment_id: z.string().uuid(),
  service_type: z.string().optional(),
  service_date: z.string().optional(),
  labour_cost: z.number().min(0).optional(),
  spare_parts_cost: z.number().min(0).optional(),
  vendor_or_mechanic: z.string().optional().nullable(),
  severity: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  issue_description: z.string().optional(),
  repair_cost: z.number().min(0).optional(),
})

export async function GET() {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const [mRes, bRes] = await Promise.all([
    supabase.from('maintenance_records').select('*, equipment:equipment(name)').order('service_date', { ascending: false }),
    supabase.from('breakdown_reports').select('*, equipment:equipment(name)').order('reported_date', { ascending: false }),
  ])

  if (mRes.error) return NextResponse.json({ error: mRes.error.message }, { status: 500 })
  return NextResponse.json({ maintenance: mRes.data, breakdowns: bRes.data || [] })
}

export async function POST(request: Request) {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const parsed = maintSchema.safeParse(await request.json())
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })

  const d = parsed.data
  if (d.kind === 'breakdown') {
    const { data, error } = await supabase
      .from('breakdown_reports')
      .insert({
        equipment_id: d.equipment_id,
        severity: d.severity || 'high',
        issue_description: d.issue_description || 'Equipment breakdown reported',
        repair_cost: d.repair_cost || 0,
        repair_status: 'reported',
      })
      .select()
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    await supabase.from('equipment').update({ status: 'breakdown' }).eq('id', d.equipment_id)
    await createInAppNotification(supabase, {
      title: 'Equipment Breakdown Alert',
      message: d.issue_description || 'A machine has been marked as broken down.',
      type: 'breakdown',
      priority: d.severity === 'critical' ? 'critical' : 'high',
      link: '/maintenance',
      equipment_id: d.equipment_id,
    })

    return NextResponse.json({ data }, { status: 201 })
  }

  const labour = d.labour_cost || 0
  const parts = d.spare_parts_cost || 0
  const { data, error } = await supabase
    .from('maintenance_records')
    .insert({
      equipment_id: d.equipment_id,
      service_type: d.service_type || 'Routine Service',
      service_date: d.service_date || new Date().toISOString().slice(0, 10),
      labour_cost: labour,
      spare_parts_cost: parts,
      total_cost: labour + parts,
      vendor_or_mechanic: d.vendor_or_mechanic || null,
      status: 'completed',
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data }, { status: 201 })
}
