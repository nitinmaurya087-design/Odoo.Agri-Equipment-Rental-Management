import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

const settingsSchema = z.object({
  business_name: z.string().min(2).max(120),
  contact_phone: z.string().max(30).optional().nullable(),
  contact_email: z.string().email().optional().or(z.literal('')).nullable(),
  address: z.string().max(300).optional().nullable(),
  currency_code: z.string().min(2).max(10).default('INR'),
  currency_symbol: z.string().min(1).max(5).default('₹'),
  tax_enabled: z.boolean().default(false),
  tax_label: z.string().max(20).default('GST'),
  tax_rate: z.number().min(0).max(100).default(0),
  default_hourly_rate: z.number().min(0).default(650),
  default_daily_rate: z.number().min(0).default(3500),
  notify_booking_events: z.boolean().default(true),
  notify_payment_events: z.boolean().default(true),
  notify_maintenance_alerts: z.boolean().default(true),
})

export async function GET() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data, error } = await supabase
    .from('business_settings')
    .select('*')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ data })
}

export async function PUT(request: Request) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const parsed = settingsSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const { data: existing } = await supabase
      .from('business_settings')
      .select('id')
      .limit(1)
      .maybeSingle()

    const payload = {
      ...parsed.data,
      contact_email: parsed.data.contact_email || null,
      updated_by: user.id,
      updated_at: new Date().toISOString(),
    }

    const result = existing
      ? await supabase
          .from('business_settings')
          .update(payload)
          .eq('id', existing.id)
          .select()
          .single()
      : await supabase.from('business_settings').insert(payload).select().single()

    if (result.error) {
      return NextResponse.json({ error: result.error.message }, { status: 500 })
    }

    await supabase.from('audit_logs').insert({
      actor_id: user.id,
      entity_type: 'business_settings',
      entity_id: result.data.id,
      action: 'updated',
      details: { tax_enabled: payload.tax_enabled, tax_rate: payload.tax_rate },
    })

    return NextResponse.json({ data: result.data })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
