import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { query, withTransaction } from '@/lib/db'
import { generateCode } from '@/lib/utils'
import { createInAppNotification } from '@/lib/notifications'

const paymentSchema = z.object({
  farmer_id: z.string().uuid(),
  invoice_id: z.string().uuid().optional().nullable(),
  amount: z.number().positive(),
  payment_method: z.enum(['cash', 'upi', 'bank_transfer', 'cheque']),
  reference_number: z.string().trim().max(120).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
})

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const { rows } = await query('SELECT * FROM payments ORDER BY payment_date DESC')
  return NextResponse.json({
    data: rows,
    onlinePaymentGateway: 'not_configured',
  })
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse || !user) return errorResponse!
  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = paymentSchema.safeParse(body.data)
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  const d = parsed.data
  const payCode = generateCode('PAY')

  try {
    const result = await withTransaction(async (client) => {
      if (d.invoice_id) {
        const inv = await client.query<{
          id: string
          booking_id: string | null
          total_amount: string
          paid_amount: string
          balance_amount: string
        }>(
          'SELECT id, booking_id, total_amount, paid_amount, balance_amount FROM invoices WHERE id = $1 FOR UPDATE',
          [d.invoice_id]
        )
        if (inv.rows.length === 0) {
          return { status: 404 as const, error: 'Invoice not found.' }
        }
        const bal = Number(inv.rows[0].balance_amount)
        if (d.amount > bal + 0.01) {
          return { status: 400 as const, error: `Payment exceeds remaining balance of ₹${bal}.` }
        }
        const newPaid = Math.round((Number(inv.rows[0].paid_amount) + d.amount) * 100) / 100
        const newBal = Math.max(0, Math.round((Number(inv.rows[0].total_amount) - newPaid) * 100) / 100)
        const nextStatus = newBal === 0 ? 'paid' : 'partial'
        await client.query(
          'UPDATE invoices SET paid_amount = $2, balance_amount = $3, status = $4 WHERE id = $1',
          [d.invoice_id, newPaid, newBal, nextStatus]
        )
        if (inv.rows[0].booking_id) {
          await client.query(
            'UPDATE bookings SET payment_status = $2, balance_amount = $3, updated_at = NOW() WHERE id = $1',
            [inv.rows[0].booking_id, nextStatus, newBal]
          )
        }
      }

      if (d.reference_number) {
        const dup = await client.query<{ payment_code: string }>(
          'SELECT payment_code FROM payments WHERE reference_number = $1 LIMIT 1',
          [d.reference_number]
        )
        if (dup.rows.length > 0) {
          return {
            status: 409 as const,
            error: `Duplicate payment reference (${dup.rows[0].payment_code}).`,
          }
        }
      }

      const res = await client.query(
        `INSERT INTO payments (payment_code, farmer_id, invoice_id, amount, payment_method, reference_number, notes, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
        [payCode, d.farmer_id, d.invoice_id || null, d.amount, d.payment_method, d.reference_number || null, d.notes || null, user.id]
      )
      await client.query(
        `INSERT INTO farmer_ledger_entries (farmer_id, invoice_id, payment_id, entry_type, description, debit, credit, created_by)
         VALUES ($1,$2,$3,'payment',$4,0,$5,$6)`,
        [d.farmer_id, d.invoice_id || null, res.rows[0].id, `Payment ${payCode} via ${d.payment_method.toUpperCase()}`, d.amount, user.id]
      )
      return { status: 201 as const, data: res.rows[0] }
    })

    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status })
    }

    await createInAppNotification({
      title: `Payment Recorded (${payCode})`,
      message: `₹${d.amount} manual payment recorded.`,
      type: 'payment',
      link: '/payments',
      farmer_id: d.farmer_id,
    })
    return NextResponse.json(
      { data: result.data, onlinePaymentGateway: 'not_configured' },
      { status: 201 }
    )
  } catch {
    return NextResponse.json({ error: 'Failed to record payment.' }, { status: 500 })
  }
}
