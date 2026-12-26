import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { generateCode } from '@/lib/utils'
import { createInAppNotification } from '@/lib/notifications'

const paymentSchema = z.object({
  farmer_id: z.string().uuid(),
  invoice_id: z.string().uuid().optional().nullable(),
  booking_id: z.string().uuid().optional().nullable(),
  amount: z.number().positive(),
  payment_method: z.enum(['cash', 'upi', 'bank_transfer', 'cheque']),
  reference_number: z.string().optional().nullable(),
  payment_date: z.string().optional(),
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
    const parsed = paymentSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const data = parsed.data
    const payDate = data.payment_date || new Date().toISOString().slice(0, 10)
    const payCode = generateCode('PAY')

    // If linked to an invoice, validate balance to prevent overpayment
    let invoiceRec: { id: string; invoice_number: string; total_amount: number; paid_amount: number; balance_amount: number } | null = null
    if (data.invoice_id) {
      const { data: inv, error: invErr } = await supabase
        .from('invoices')
        .select('id, invoice_number, total_amount, paid_amount, balance_amount')
        .eq('id', data.invoice_id)
        .single()

      if (invErr || !inv) {
        return NextResponse.json({ error: 'Selected invoice not found.' }, { status: 404 })
      }
      if (data.amount > Number(inv.balance_amount) + 0.01) {
        return NextResponse.json(
          { error: `Payment exceeds invoice remaining balance of ₹${inv.balance_amount}.` },
          { status: 400 }
        )
      }
      invoiceRec = inv
    }

    const { data: created, error: insertErr } = await supabase
      .from('payments')
      .insert({
        payment_code: payCode,
        farmer_id: data.farmer_id,
        invoice_id: data.invoice_id || null,
        booking_id: data.booking_id || null,
        amount: data.amount,
        payment_method: data.payment_method,
        reference_number: data.reference_number || null,
        payment_date: payDate,
        notes: data.notes || null,
        created_by: user.id,
      })
      .select()
      .single()

    if (insertErr) {
      return NextResponse.json({ error: insertErr.message }, { status: 500 })
    }

    // Update invoice balance & status
    if (invoiceRec) {
      const newPaid = Math.round((Number(invoiceRec.paid_amount) + data.amount) * 100) / 100
      const newBalance = Math.max(0, Math.round((Number(invoiceRec.total_amount) - newPaid) * 100) / 100)
      const newStatus = newBalance === 0 ? 'paid' : 'partial'
      await supabase
        .from('invoices')
        .update({ paid_amount: newPaid, balance_amount: newBalance, status: newStatus })
        .eq('id', invoiceRec.id)
    }

    // Record auditable farmer ledger credit entry
    await supabase.from('farmer_ledger_entries').insert({
      farmer_id: data.farmer_id,
      invoice_id: data.invoice_id || null,
      payment_id: created.id,
      entry_type: 'payment',
      description: `Payment ${payCode} via ${data.payment_method.toUpperCase()}${
        invoiceRec ? ` (${invoiceRec.invoice_number})` : ''
      }`,
      debit: 0,
      credit: data.amount,
      entry_date: payDate,
      created_by: user.id,
    })

    await createInAppNotification(supabase, {
      title: `Payment Received (${payCode})`,
      message: `₹${data.amount} received via ${data.payment_method.toUpperCase()}.`,
      type: 'payment',
      priority: 'low',
      link: '/payments',
      farmer_id: data.farmer_id,
      invoice_id: data.invoice_id || null,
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
    .from('payments')
    .select('*, farmer:farmers(id, full_name, mobile), invoice:invoices(id, invoice_number)')
    .order('payment_date', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function PATCH(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const reverseSchema = z.object({
    id: z.string().uuid(),
    reason: z.string().min(3).max(300),
  })
  const parsed = reverseSchema.safeParse(await request.json())
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })

  const { data: pay } = await supabase
    .from('payments')
    .select('id, payment_code, farmer_id, invoice_id, amount, is_reversed')
    .eq('id', parsed.data.id)
    .single()

  if (!pay) return NextResponse.json({ error: 'Payment not found' }, { status: 404 })
  if (pay.is_reversed) return NextResponse.json({ error: 'Payment already reversed' }, { status: 409 })

  const { data, error } = await supabase
    .from('payments')
    .update({
      is_reversed: true,
      reversal_reason: parsed.data.reason,
      reversed_at: new Date().toISOString(),
    })
    .eq('id', pay.id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Restore invoice balance if linked
  if (pay.invoice_id) {
    const { data: inv } = await supabase
      .from('invoices')
      .select('id, total_amount, paid_amount')
      .eq('id', pay.invoice_id)
      .single()

    if (inv) {
      const newPaid = Math.max(0, Math.round((Number(inv.paid_amount) - Number(pay.amount)) * 100) / 100)
      const newBalance = Math.max(0, Math.round((Number(inv.total_amount) - newPaid) * 100) / 100)
      const newStatus = newPaid === 0 ? 'unpaid' : 'partial'
      await supabase
        .from('invoices')
        .update({ paid_amount: newPaid, balance_amount: newBalance, status: newStatus })
        .eq('id', inv.id)
    }
  }

  // Record auditable reversing debit in farmer ledger
  await supabase.from('farmer_ledger_entries').insert({
    farmer_id: pay.farmer_id,
    invoice_id: pay.invoice_id || null,
    payment_id: pay.id,
    entry_type: 'reversal',
    description: `Payment ${pay.payment_code || pay.id} reversed: ${parsed.data.reason}`,
    debit: Number(pay.amount),
    credit: 0,
    entry_date: new Date().toISOString().slice(0, 10),
    created_by: user.id,
  })

  return NextResponse.json({ data })
}
