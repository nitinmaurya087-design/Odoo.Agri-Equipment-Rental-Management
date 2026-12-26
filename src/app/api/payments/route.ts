import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { query, withTransaction } from '@/lib/db'
import { generateCode } from '@/lib/utils'
import { createInAppNotification } from '@/lib/notifications'

const paymentSchema = z.object({
  farmer_id: z.string().uuid(),
  invoice_id: z.string().uuid().optional().nullable(),
  amount: z.number().positive(),
  payment_method: z.enum(['cash', 'upi', 'bank_transfer', 'cheque']),
  reference_number: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
})

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const { rows } = await query('SELECT * FROM payments ORDER BY payment_date DESC')
  return NextResponse.json({ data: rows })
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse || !user) return errorResponse!
  const parsed = paymentSchema.safeParse(await request.json())
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  const d = parsed.data
  const payCode = generateCode('PAY')

  const created = await withTransaction(async (client) => {
    if (d.invoice_id) {
      const inv = await client.query<{ id: string; total_amount: string; paid_amount: string; balance_amount: string }>(
        'SELECT id, total_amount, paid_amount, balance_amount FROM invoices WHERE id = $1 FOR UPDATE',
        [d.invoice_id]
      )
      if (inv.rows.length === 0) throw new Error('Invoice not found')
      const bal = Number(inv.rows[0].balance_amount)
      if (d.amount > bal + 0.01) throw new Error(`Payment exceeds remaining balance of ₹${bal}.`)
      const newPaid = Math.round((Number(inv.rows[0].paid_amount) + d.amount) * 100) / 100
      const newBal = Math.max(0, Math.round((Number(inv.rows[0].total_amount) - newPaid) * 100) / 100)
      await client.query('UPDATE invoices SET paid_amount = $2, balance_amount = $3, status = $4 WHERE id = $1', [d.invoice_id, newPaid, newBal, newBal === 0 ? 'paid' : 'partial'])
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
    return res.rows[0]
  })

  await createInAppNotification({ title: `Payment Received (${payCode})`, message: `₹${d.amount} received.`, type: 'payment', link: '/payments', farmer_id: d.farmer_id })
  return NextResponse.json({ data: created }, { status: 201 })
}
