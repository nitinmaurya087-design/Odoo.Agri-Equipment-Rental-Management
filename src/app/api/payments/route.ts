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
