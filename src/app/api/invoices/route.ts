import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { query, withTransaction } from '@/lib/db'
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
  notes: z.string().optional().nullable(),
})

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const { rows } = await query('SELECT * FROM invoices ORDER BY created_at DESC')
  return NextResponse.json({ data: rows })
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse || !user) return errorResponse!
  const parsed = invoiceSchema.safeParse(await request.json())
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  const d = parsed.data

  const subtotal = Math.round(d.quantity * d.unit_rate * 100) / 100
  const totalAmount = Math.max(0, Math.round((subtotal + d.additional_charges - d.discount) * 100) / 100)
  const invNum = generateCode('INV')

  const created = await withTransaction(async (client) => {
    const res = await client.query(
      `INSERT INTO invoices (invoice_number, job_id, booking_id, farmer_id, equipment_id, billing_mode, quantity, unit_label, unit_rate, subtotal, additional_charges, discount, total_amount, paid_amount, balance_amount, status, notes, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,0,$13,$14,$15,$16) RETURNING *`,
      [invNum, d.job_id || null, d.booking_id || null, d.farmer_id, d.equipment_id || null, d.billing_mode, d.quantity, d.unit_label, d.unit_rate, subtotal, d.additional_charges, d.discount, totalAmount, totalAmount === 0 ? 'paid' : 'unpaid', d.notes || null, user.id]
    )
    await client.query(
      `INSERT INTO farmer_ledger_entries (farmer_id, invoice_id, entry_type, description, debit, credit, created_by)
       VALUES ($1,$2,'invoice',$3,$4,0,$5)`,
      [d.farmer_id, res.rows[0].id, `Invoice ${invNum} (GST-free)`, totalAmount, user.id]
    )
    return res.rows[0]
  })

  await createInAppNotification({ title: `Invoice ${invNum} Generated`, message: `GST-free invoice of ₹${totalAmount} created.`, type: 'payment', link: '/invoices', farmer_id: d.farmer_id, invoice_id: created.id as string })
  return NextResponse.json({ data: created }, { status: 201 })
}
