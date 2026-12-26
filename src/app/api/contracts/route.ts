import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { query, withTransaction } from '@/lib/db'
import { generateCode } from '@/lib/utils'
import { CONTRACT_STATUSES, calculateContractTotal } from '@/lib/erp-rules'

const createContractSchema = z.object({
  lead_id: z.string().uuid().optional().nullable(),
  farmer_id: z.string().uuid().optional().nullable(),
  booking_id: z.string().uuid().optional().nullable(),
  equipment_id: z.string().uuid().optional().nullable(),
  operator_id: z.string().uuid().optional().nullable(),
  pricing_model: z.enum(['hourly', 'per_acre', 'daily', 'weekly', 'monthly', 'custom']).default('hourly'),
  unit_rate: z.number().min(0),
  duration_units: z.number().positive(),
  security_deposit: z.number().min(0).default(0),
  start_date: z.string().optional().nullable(),
  expected_return_date: z.string().optional().nullable(),
  delivery_location: z.string().max(200).optional().nullable(),
  terms: z.string().max(1500).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
})

const patchContractSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(CONTRACT_STATUSES).optional(),
  expected_return_date: z.string().optional().nullable(),
  actual_return_date: z.string().optional().nullable(),
  deposit_refunded: z.number().min(0).optional(),
  damage_charges: z.number().min(0).optional(),
  late_return_charges: z.number().min(0).optional(),
  event_summary: z.string().max(500).optional().nullable(),
})

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  try {
    const { rows } = await query(
      `SELECT rc.*, f.full_name AS farmer_name, e.name AS equipment_name, o.full_name AS operator_name
       FROM rental_contracts rc
       LEFT JOIN farmers f ON f.id = rc.farmer_id
       LEFT JOIN equipment e ON e.id = rc.equipment_id
       LEFT JOIN operators o ON o.id = rc.operator_id
       ORDER BY rc.updated_at DESC`
    )
    return NextResponse.json({ data: rows })
  } catch {
    return NextResponse.json({ error: 'Contracts table unavailable. Run migration 006.' }, { status: 503 })
  }
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse || !user) return errorResponse!

  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = createContractSchema.safeParse(body.data)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed. Provide unit_rate and duration_units.' }, { status: 400 })
  }
  const d = parsed.data
  const totalAmount = calculateContractTotal({
    unitRate: d.unit_rate,
    durationUnits: d.duration_units,
  })

  try {
    const created = await withTransaction(async (client) => {
      const code = generateCode('CNT')
      const inserted = await client.query(
        `INSERT INTO rental_contracts (
          contract_code, lead_id, farmer_id, booking_id, equipment_id, operator_id,
          status, pricing_model, unit_rate, duration_units, security_deposit, total_amount,
          start_date, expected_return_date, delivery_location, terms, notes, created_by
        ) VALUES ($1,$2,$3,$4,$5,$6,'quotation',$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) RETURNING *`,
        [
          code,
          d.lead_id || null,
          d.farmer_id || null,
          d.booking_id || null,
          d.equipment_id || null,
          d.operator_id || null,
          d.pricing_model,
          d.unit_rate,
          d.duration_units,
          d.security_deposit,
          totalAmount,
          d.start_date || null,
          d.expected_return_date || null,
          d.delivery_location || null,
          d.terms || null,
          d.notes || null,
          user.id,
        ]
      )
      const contract = inserted.rows[0]
      await client.query(
        `INSERT INTO contract_events (contract_id, event_type, summary, created_by)
         VALUES ($1, 'created', $2, $3)`,
        [contract.id, `Quotation ${code} created (${d.pricing_model}, GST-free total ₹${totalAmount})`, user.id]
      )
      return contract
    })

    return NextResponse.json({ data: created }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Could not create rental contract.' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse || !user) return errorResponse!

  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = patchContractSchema.safeParse(body.data)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed.' }, { status: 400 })
  }
  const d = parsed.data

  try {
    const updated = await withTransaction(async (client) => {
      const existingRes = await client.query<{
        id: string
        status: string
        unit_rate: string
        duration_units: string
        damage_charges: string
        late_return_charges: string
        revision_no: number
      }>('SELECT * FROM rental_contracts WHERE id = $1 FOR UPDATE', [d.id])
      if (existingRes.rows.length === 0) return null
      const curr = existingRes.rows[0]

      const nextDamage = d.damage_charges ?? Number(curr.damage_charges || 0)
      const nextLate = d.late_return_charges ?? Number(curr.late_return_charges || 0)
      const nextTotal = calculateContractTotal({
        unitRate: Number(curr.unit_rate || 0),
        durationUnits: Number(curr.duration_units || 0),
        damageCharges: nextDamage,
        lateReturnCharges: nextLate,
      })

      const res = await client.query(
        `UPDATE rental_contracts
         SET status = COALESCE($2, status),
             expected_return_date = COALESCE($3, expected_return_date),
             actual_return_date = COALESCE($4, actual_return_date),
             deposit_refunded = COALESCE($5, deposit_refunded),
             damage_charges = $6,
             late_return_charges = $7,
             total_amount = $8,
             revision_no = CASE WHEN $2 = 'extended' THEN revision_no + 1 ELSE revision_no END,
             approved_by = CASE WHEN $2 = 'approved' THEN $9 ELSE approved_by END,
             approved_at = CASE WHEN $2 = 'approved' THEN NOW() ELSE approved_at END,
             updated_at = NOW()
         WHERE id = $1 RETURNING *`,
        [
          d.id,
          d.status ?? null,
          d.expected_return_date ?? null,
          d.actual_return_date ?? null,
          d.deposit_refunded ?? null,
          nextDamage,
          nextLate,
          nextTotal,
          user.id,
        ]
      )

      await client.query(
        `INSERT INTO contract_events (contract_id, event_type, summary, created_by)
         VALUES ($1, $2, $3, $4)`,
        [
          d.id,
          d.status || 'updated',
          d.event_summary || `Contract updated${d.status ? ` → ${d.status}` : ''} (Total ₹${nextTotal})`,
          user.id,
        ]
      )
      return res.rows[0]
    })

    if (!updated) return NextResponse.json({ error: 'Contract not found.' }, { status: 404 })
    return NextResponse.json({ data: updated })
  } catch {
    return NextResponse.json({ error: 'Could not update contract.' }, { status: 500 })
  }
}
