import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { query } from '@/lib/db'
import { generateInvoicePdfBytes } from '@/lib/server-pdf'

const idSchema = z.string().uuid()

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const { id } = await context.params
  const parsed = idSchema.safeParse(id)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid invoice ID.' }, { status: 400 })
  }

  try {
    const res = await query<{
      invoice_number: string
      invoice_date: string
      due_date: string | null
      status: string
      billing_mode: string
      quantity: string
      unit_label: string
      unit_rate: string
      subtotal: string
      additional_charges: string
      discount: string
      tax_rate: string | null
      tax_amount: string | null
      total_amount: string
      paid_amount: string
      balance_amount: string
      notes: string | null
      farmer_name: string | null
      farmer_mobile: string | null
      district: string | null
      village_name: string | null
      equipment_name: string | null
    }>(
      `SELECT i.invoice_number, i.invoice_date::text, i.due_date::text, i.status,
              i.billing_mode, i.quantity, i.unit_label, i.unit_rate, i.subtotal,
              i.additional_charges, i.discount, i.tax_rate, i.tax_amount,
              i.total_amount, i.paid_amount, i.balance_amount, i.notes,
              f.full_name AS farmer_name, f.mobile AS farmer_mobile, f.district,
              v.name AS village_name,
              e.name AS equipment_name
       FROM invoices i
       LEFT JOIN farmers f ON f.id = i.farmer_id
       LEFT JOIN villages v ON v.id = f.village_id
       LEFT JOIN equipment e ON e.id = i.equipment_id
       WHERE i.id = $1
       LIMIT 1`,
      [parsed.data]
    )

    if (res.rows.length === 0) {
      return NextResponse.json({ error: 'Invoice not found.' }, { status: 404 })
    }

    const row = res.rows[0]
    const total = Number(row.total_amount || 0)
    const balance = Number(row.balance_amount || 0)
    const paid = Number(row.paid_amount ?? Math.max(0, total - balance))

    const pdfBytes = await generateInvoicePdfBytes({
      invoiceNumber: row.invoice_number,
      invoiceDate: row.invoice_date,
      dueDate: row.due_date,
      status: row.status,
      farmerName: row.farmer_name || 'Farmer',
      farmerMobile: row.farmer_mobile,
      villageName: row.village_name,
      district: row.district,
      equipmentName: row.equipment_name,
      serviceSummary: row.notes || `${row.billing_mode} agricultural equipment rental`,
      quantity: Number(row.quantity || 1),
      unitLabel: row.unit_label || 'units',
      unitRate: Number(row.unit_rate || 0),
      subtotal: Number(row.subtotal || total),
      additionalCharges: Number(row.additional_charges || 0),
      discount: Number(row.discount || 0),
      taxRate: Number(row.tax_rate || 0),
      taxAmount: Number(row.tax_amount || 0),
      totalAmount: total,
      paidAmount: paid,
      balanceAmount: balance,
    })

    const safeFile = row.invoice_number.replace(/[^A-Za-z0-9._-]/g, '_')
    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${safeFile}.pdf"`,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch {
    return NextResponse.json({ error: 'Failed to generate invoice PDF.' }, { status: 500 })
  }
}
