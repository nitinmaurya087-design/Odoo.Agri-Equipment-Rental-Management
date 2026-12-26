import { NextResponse } from 'next/server'
import { withTransaction } from '@/lib/db'
import { generateCode } from '@/lib/utils'
import { isRazorpayWebhookConfigured, verifyRazorpayWebhookSignature } from '@/lib/razorpay'

interface RazorpayWebhookEvent {
  event?: string
  payload?: {
    payment?: {
      entity?: {
        id?: string
        amount?: number
        status?: string
        notes?: {
          invoice_id?: string
          farmer_id?: string
        }
      }
    }
  }
}

export async function POST(request: Request) {
  if (!isRazorpayWebhookConfigured()) {
    return NextResponse.json(
      { error: 'Razorpay webhook is not configured.' },
      { status: 503 }
    )
  }

  const rawBody = await request.text()
  const signature = request.headers.get('x-razorpay-signature') || ''

  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 400 })
  }

  let event: RazorpayWebhookEvent
  try {
    event = JSON.parse(rawBody) as RazorpayWebhookEvent
  } catch {
    return NextResponse.json({ error: 'Malformed JSON payload.' }, { status: 400 })
  }

  if (event.event !== 'payment.captured') {
    return NextResponse.json({ received: true, ignored: true })
  }

  const entity = event.payload?.payment?.entity
  const paymentId = entity?.id
  const amountINR = entity?.amount ? Math.round(entity.amount) / 100 : 0
  const invoiceId = entity?.notes?.invoice_id
  const farmerId = entity?.notes?.farmer_id

  if (!paymentId || !invoiceId || !farmerId || amountINR <= 0) {
    return NextResponse.json({ error: 'Missing required payment metadata.' }, { status: 400 })
  }

  try {
    const outcome = await withTransaction(async (client) => {
      // Idempotency guard: ignore duplicate webhook deliveries for the same Razorpay payment ID
      const existing = await client.query<{ id: string }>(
        'SELECT id FROM payments WHERE reference_number = $1 LIMIT 1',
        [paymentId]
      )
      if (existing.rows.length > 0) {
        return { duplicate: true }
      }

      const invRes = await client.query<{
        id: string
        booking_id: string | null
        total_amount: string
        paid_amount: string
        balance_amount: string
      }>(
        'SELECT id, booking_id, total_amount, paid_amount, balance_amount FROM invoices WHERE id = $1 FOR UPDATE',
        [invoiceId]
      )
      if (invRes.rows.length === 0) {
        return { notFound: true }
      }

      const inv = invRes.rows[0]
      const newPaid = Math.min(
        Number(inv.total_amount),
        Math.round((Number(inv.paid_amount) + amountINR) * 100) / 100
      )
      const newBal = Math.max(0, Math.round((Number(inv.total_amount) - newPaid) * 100) / 100)
      const nextStatus = newBal === 0 ? 'paid' : 'partial'

      await client.query(
        'UPDATE invoices SET paid_amount = $2, balance_amount = $3, status = $4 WHERE id = $1',
        [invoiceId, newPaid, newBal, nextStatus]
      )
      if (inv.booking_id) {
        await client.query(
          'UPDATE bookings SET payment_status = $2, balance_amount = $3, updated_at = NOW() WHERE id = $1',
          [inv.booking_id, nextStatus, newBal]
        )
      }

      const payCode = generateCode('PAY')
      const inserted = await client.query<{ id: string }>(
        `INSERT INTO payments (payment_code, farmer_id, invoice_id, amount, payment_method, reference_number, notes)
         VALUES ($1,$2,$3,$4,'upi',$5,'Verified via Razorpay webhook') RETURNING id`,
        [payCode, farmerId, invoiceId, amountINR, paymentId]
      )
      await client.query(
        `INSERT INTO farmer_ledger_entries (farmer_id, invoice_id, payment_id, entry_type, description, debit, credit)
         VALUES ($1,$2,$3,'payment',$4,0,$5)`,
        [farmerId, invoiceId, inserted.rows[0].id, `Razorpay ${payCode}`, amountINR]
      )

      return { recorded: true, payCode }
    })

    return NextResponse.json({ received: true, ...outcome })
  } catch {
    return NextResponse.json({ error: 'Webhook processing failed.' }, { status: 500 })
  }
}
