import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { query, withTransaction } from '@/lib/db'
import { generateCode } from '@/lib/utils'
import { validateStockMovement } from '@/lib/erp-rules'
import { createInAppNotification } from '@/lib/notifications'

const createPartSchema = z.object({
  name: z.string().min(2).max(120),
  category: z.string().max(80).default('General'),
  compatible_equipment: z.string().max(200).optional().nullable(),
  quantity_on_hand: z.number().int().min(0).default(0),
  reorder_threshold: z.number().int().min(0).default(5),
  unit_cost: z.number().min(0).default(0),
  supplier_name: z.string().max(120).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
})

const stockMoveSchema = z.object({
  part_id: z.string().uuid(),
  maintenance_task_id: z.string().uuid().optional().nullable(),
  movement_type: z.enum(['purchase', 'maintenance_use', 'adjustment', 'return']),
  quantity: z.number().int(),
  unit_cost: z.number().min(0).optional().nullable(),
  notes: z.string().max(400).optional().nullable(),
})

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  try {
    const [partsRes, movesRes] = await Promise.all([
      query('SELECT * FROM inventory_parts ORDER BY name ASC'),
      query(
        `SELECT m.*, p.part_code, p.name AS part_name
         FROM inventory_part_movements m
         LEFT JOIN inventory_parts p ON p.id = m.part_id
         ORDER BY m.created_at DESC LIMIT 100`
      ),
    ])
    return NextResponse.json({ data: partsRes.rows, movements: movesRes.rows })
  } catch {
    return NextResponse.json({ error: 'Inventory parts tables unavailable. Run migration 007.' }, { status: 503 })
  }
}

export async function POST(request: Request) {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = createPartSchema.safeParse(body.data)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed. Provide part name.' }, { status: 400 })
  }
  const d = parsed.data
  try {
    const { rows } = await query(
      `INSERT INTO inventory_parts (part_code, name, category, compatible_equipment, quantity_on_hand, reorder_threshold, unit_cost, supplier_name, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [
        generateCode('PRT'),
        d.name.trim(),
        d.category,
        d.compatible_equipment || null,
        d.quantity_on_hand,
        d.reorder_threshold,
        d.unit_cost,
        d.supplier_name || null,
        d.notes || null,
      ]
    )
    return NextResponse.json({ data: rows[0] }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Could not create spare part.' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse || !user) return errorResponse!

  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = stockMoveSchema.safeParse(body.data)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Valid part_id, movement_type, and quantity are required.' }, { status: 400 })
  }
  const d = parsed.data

  try {
    const outcome = await withTransaction(async (client) => {
      const pRes = await client.query<{
        id: string
        name: string
        part_code: string
        quantity_on_hand: number
        reorder_threshold: number
      }>('SELECT * FROM inventory_parts WHERE id = $1 FOR UPDATE', [d.part_id])
      if (pRes.rows.length === 0) return { notFound: true as const }
      const part = pRes.rows[0]

      const check = validateStockMovement({
        currentQty: Number(part.quantity_on_hand || 0),
        movementType: d.movement_type,
        quantity: d.quantity,
      })
      if (!check.valid) return { invalid: true as const, error: check.error }

      const updated = await client.query(
        'UPDATE inventory_parts SET quantity_on_hand = $2, updated_at = NOW() WHERE id = $1 RETURNING *',
        [d.part_id, check.nextQty]
      )
      await client.query(
        `INSERT INTO inventory_part_movements (part_id, maintenance_task_id, movement_type, quantity_delta, unit_cost, notes, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [
          d.part_id,
          d.maintenance_task_id || null,
          d.movement_type,
          check.delta,
          d.unit_cost ?? null,
          d.notes || null,
          user.id,
        ]
      )

      return {
        part: updated.rows[0],
        lowStock: check.nextQty <= Number(part.reorder_threshold || 5),
      }
    })

    if ('notFound' in outcome) return NextResponse.json({ error: 'Part not found.' }, { status: 404 })
    if ('invalid' in outcome) return NextResponse.json({ error: outcome.error }, { status: 400 })

    if (outcome.lowStock) {
      await createInAppNotification({
        title: `Low Stock: ${outcome.part.name}`,
        message: `${outcome.part.part_code} is at ${outcome.part.quantity_on_hand} units (reorder threshold: ${outcome.part.reorder_threshold}).`,
        type: 'maintenance',
        priority: 'high',
        link: '/inventory',
      })
    }

    return NextResponse.json({ data: outcome.part, lowStock: outcome.lowStock })
  } catch {
    return NextResponse.json({ error: 'Could not record stock movement.' }, { status: 500 })
  }
}
