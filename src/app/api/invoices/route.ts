import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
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
  tax_rate: z.number().min(0).max(28).default(0),
  due_date: z.string().optional().nullable(),
  invoice_language: z.enum(['en', 'hi']).default('en'),
  notes: z.string().optional().nullable(),
})

const patchSchema = z.object({
  id: z.string().uuid(),
  action: z.enum(['finalize', 'update']).default('update'),
  additional_charges: z.number().min(0).optional(),
  discount: z.number().min(0).optional(),
  tax_rate: z.number().min(0).max(28).optional(),
  due_date: z.string().optional().nullable(),
  invoice_language: z.enum(['en', 'hi']).optional(),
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
  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = invoiceSchema.safeParse(body.data)
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  const d = parsed.data

  const subtotal = Math.round(d.quantity * d.unit_rate * 100) / 100
  const taxable = Math.max(0, subtotal + d.additional_charges - d.discount)
  const taxAmount = Math.round(((taxable * d.tax_rate) / 100) * 100) / 100
  const totalAmount = Math.max(0, Math.round((taxable + taxAmount) * 100) / 100)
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
      [d.farmer_id, res.rows[0].id, `Invoice ${invNum}${d.tax_rate > 0 ? ` (Tax ${d.tax_rate}%)` : ' (GST-free)'}`, totalAmount, user.id]
    )
    return res.rows[0]
  })

  await createInAppNotification({
    title: `Invoice ${invNum} Generated`,
    message: `Invoice of ₹${totalAmount} created (${d.tax_rate > 0 ? `Tax ${d.tax_rate}%` : 'GST-free'}).`,
    type: 'payment',
    link: '/invoices',
    farmer_id: d.farmer_id,
    invoice_id: created.id as string,
  })
  return NextResponse.json({ data: created }, { status: 201 })
}

export async function PATCH(request: Request) {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse || !user) return errorResponse!
  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = patchSchema.safeParse(body.data)
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  const d = parsed.data

  try {
    const updated = await withTransaction(async (client) => {
      const currRes = await client.query<{
        id: string
        status: string
        paid_amount: number
        subtotal: number
        additional_charges: number
        discount: number
      }>('SELECT id, status, paid_amount, subtotal, additional_charges, discount FROM invoices WHERE id = $1 FOR UPDATE', [d.id])
      if (currRes.rows.length === 0) return { status: 404 as const, error: 'Invoice not found.' }
      const curr = currRes.rows[0]

      // Prevent silent alteration of paid invoices
      if (Number(curr.paid_amount) > 0 && d.action === 'update') {
        return { status: 409 as const, error: 'Cannot alter an invoice after payments have been recorded.' }
      }

      const additional = d.additional_charges ?? Number(curr.additional_charges)
      const discount = d.discount ?? Number(curr.discount)
      const subtotal = Number(curr.subtotal)
      const taxRate = d.tax_rate ?? 0
      const taxable = Math.max(0, subtotal + additional - discount)
      const taxAmount = Math.round(((taxable * taxRate) / 100) * 100) / 100
      const total = Math.max(0, Math.round((taxable + taxAmount) * 100) / 100)
      const balance = Math.max(0, Math.round((total - Number(curr.paid_amount)) * 100) / 100)

      const res = await client.query(
        `UPDATE invoices
         SET additional_charges = $2, discount = $3, total_amount = $4, balance_amount = $5,
             notes = COALESCE($6, notes), updated_at = NOW()
         WHERE id = $1 RETURNING *`,
        [d.id, additional, discount, total, balance, d.notes ?? null]
      )
      return { status: 200 as const, data: res.rows[0] }
    })

    if ('error' in updated) {
      return NextResponse.json({ error: updated.error }, { status: updated.status })
    }
    return NextResponse.json({ data: updated.data })
  } catch {
    return NextResponse.json({ error: 'Failed to update invoice.' }, { status: 500 })
  }
}
