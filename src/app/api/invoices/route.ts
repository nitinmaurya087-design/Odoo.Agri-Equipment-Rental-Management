import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { generateCode } from '@/lib/utils'
import { createInAppNotification } from '@/lib/notifications'

const invoiceSchema = z.object({
  job_id: z.string().uuid().optional().nullable(),
  booking_id: z.string().uuid().optional().nullable(),
  farmer_id: z.string().uuid(),
  equipment_id: z.string().uuid().optional().nullable(),
  billing_mode: z.enum(['hourly', 'area', 'flat']),
  quantity: z.number().min(0),
  unit_label: z.string().min(1),
  unit_rate: z.number().min(0),
  additional_charges: z.number().min(0).default(0),
  discount: z.number().min(0).default(0),
  invoice_date: z.string().optional(),
  due_date: z.string().optional().nullable(),
  is_replacement: z.boolean().default(false),
  notes: z.string().optional().nullable(),
})

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const parsed = invoiceSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const data = parsed.data

    // Prevent duplicate active invoice for the same completed job
    if (data.job_id && !data.is_replacement) {
      const { data: existing } = await supabase
        .from('invoices')
        .select('id, invoice_number')
        .eq('job_id', data.job_id)
        .neq('status', 'void')
        .eq('is_replacement', false)
        .limit(1)

      if (existing && existing.length > 0) {
        return NextResponse.json(
          {
            error: `An active invoice (${existing[0].invoice_number}) already exists for this job.`,
          },
          { status: 409 }
        )
      }
    }

    // GST-free calculation
    const subtotal = Math.round(data.quantity * data.unit_rate * 100) / 100
    const totalAmount = Math.max(
      0,
      Math.round((subtotal + data.additional_charges - data.discount) * 100) / 100
    )

    const invoiceNumber = generateCode('INV')
    const invDate = data.invoice_date || new Date().toISOString().slice(0, 10)

    const { data: created, error: insertErr } = await supabase
      .from('invoices')
      .insert({
        invoice_number: invoiceNumber,
        job_id: data.job_id || null,
        booking_id: data.booking_id || null,
        farmer_id: data.farmer_id,
        equipment_id: data.equipment_id || null,
        billing_mode: data.billing_mode,
        quantity: data.quantity,
        unit_label: data.unit_label,
        unit_rate: data.unit_rate,
        subtotal,
        additional_charges: data.additional_charges,
        discount: data.discount,
        total_amount: totalAmount,
        paid_amount: 0,
        balance_amount: totalAmount,
        invoice_date: invDate,
        due_date: data.due_date || null,
        status: totalAmount === 0 ? 'paid' : 'unpaid',
        is_replacement: data.is_replacement,
        notes: data.notes || null,
        created_by: user.id,
      })
      .select()
      .single()

    if (insertErr) {
      return NextResponse.json({ error: insertErr.message }, { status: 500 })
    }

    // Record line item & auditable farmer ledger debit entry
    await supabase.from('invoice_items').insert({
      invoice_id: created.id,
      description: `${data.billing_mode.toUpperCase()} Billing (${data.quantity} ${data.unit_label})`,
      quantity: data.quantity,
      unit: data.unit_label,
      rate: data.unit_rate,
      amount: subtotal,
    })

    await supabase.from('farmer_ledger_entries').insert({
      farmer_id: data.farmer_id,
      invoice_id: created.id,
      entry_type: 'invoice',
      description: `Invoice ${invoiceNumber} generated (GST-free)`,
      debit: totalAmount,
      credit: 0,
      entry_date: invDate,
      created_by: user.id,
    })

    await createInAppNotification(supabase, {
      title: `Invoice ${invoiceNumber} Generated`,
      message: `GST-free invoice of ₹${totalAmount} created.`,
      type: 'payment',
      priority: 'low',
      link: '/invoices',
      farmer_id: data.farmer_id,
      invoice_id: created.id,
    })

    return NextResponse.json({ data: created }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function GET() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabase
    .from('invoices')
    .select('*, farmer:farmers(id, full_name, mobile), equipment:equipment(id, name), job:jobs(id, job_code)')
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function PATCH(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const voidSchema = z.object({
    id: z.string().uuid(),
    action: z.literal('void'),
    reason: z.string().min(3).max(300),
  })
  const parsed = voidSchema.safeParse(await request.json())
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })

  const { data: inv } = await supabase
    .from('invoices')
    .select('id, invoice_number, farmer_id, total_amount, status')
    .eq('id', parsed.data.id)
    .single()

  if (!inv) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
  if (inv.status === 'void') return NextResponse.json({ error: 'Invoice is already void' }, { status: 409 })

  const { data, error } = await supabase
    .from('invoices')
    .update({ status: 'void', notes: `VOIDED: ${parsed.data.reason}` })
    .eq('id', inv.id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Preserve audit history with reversing ledger credit
  await supabase.from('farmer_ledger_entries').insert({
    farmer_id: inv.farmer_id,
    invoice_id: inv.id,
    entry_type: 'reversal',
    description: `Invoice ${inv.invoice_number} voided: ${parsed.data.reason}`,
    debit: 0,
    credit: Number(inv.total_amount || 0),
    entry_date: new Date().toISOString().slice(0, 10),
    created_by: user.id,
  })

  return NextResponse.json({ data })
}
