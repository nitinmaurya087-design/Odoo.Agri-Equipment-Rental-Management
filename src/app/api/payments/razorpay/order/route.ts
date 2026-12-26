import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { query } from '@/lib/db'
import { createRazorpayOrder, isRazorpayConfigured } from '@/lib/razorpay'

const orderSchema = z.object({
  invoice_id: z.string().uuid(),
})

export async function POST(request: Request) {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse || !user) return errorResponse!

  if (!isRazorpayConfigured()) {
    return NextResponse.json(
      {
        error:
          'Online payment gateway (Razorpay) is not configured yet. Use manual payment recording until gateway keys are configured.',
        onlinePaymentGateway: 'not_configured',
      },
      { status: 503 }
    )
  }

  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = orderSchema.safeParse(body.data)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Valid invoice_id is required.' }, { status: 400 })
  }

  try {
    const invRes = await query<{
      id: string
      invoice_number: string
      farmer_id: string
      balance_amount: string
    }>(
      'SELECT id, invoice_number, farmer_id, balance_amount FROM invoices WHERE id = $1',
      [parsed.data.invoice_id]
    )
    if (invRes.rows.length === 0) {
      return NextResponse.json({ error: 'Invoice not found.' }, { status: 404 })
    }

    const inv = invRes.rows[0]
    const balance = Number(inv.balance_amount)
    if (!Number.isFinite(balance) || balance <= 0) {
      return NextResponse.json({ error: 'Invoice has no remaining balance due.' }, { status: 400 })
    }

    // Amount is strictly derived from server-side invoice balance, never client input
    const order = await createRazorpayOrder({
      amountInPaise: Math.round(balance * 100),
      receipt: inv.invoice_number,
      notes: {
        invoice_id: inv.id,
        farmer_id: inv.farmer_id,
      },
    })

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      invoiceNumber: inv.invoice_number,
    })
  } catch {
    return NextResponse.json({ error: 'Could not initialize payment order.' }, { status: 502 })
  }
}
