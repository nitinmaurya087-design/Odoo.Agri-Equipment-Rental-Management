import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { withTransaction } from '@/lib/db'

const PRIVILEGED_ROLES = new Set(['admin', 'super_admin', 'manager', 'staff', 'dispatcher'])

const updateSchema = z.object({
  operator_id: z.string().uuid(),
  equipment_id: z.string().uuid().optional().nullable(),
  job_id: z.string().uuid().optional().nullable(),
  action: z.enum(['update', 'start', 'stop']).default('update'),
  tracking_consent: z.boolean().optional(),
  latitude: z.number().finite().min(-90).max(90).optional(),
  longitude: z.number().finite().min(-180).max(180).optional(),
  accuracy_m: z.number().finite().min(0).max(50000).optional(),
})

export async function POST(request: Request) {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse || !user) return errorResponse!

  const userRole = String((user as { role?: string }).role || '').toLowerCase()
  if (!PRIVILEGED_ROLES.has(userRole)) {
    return NextResponse.json(
      { error: 'Forbidden: insufficient permissions to update operator location.' },
      { status: 403 }
    )
  }

  let rawBody: unknown
  try {
    rawBody = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 })
  }

  const parsed = updateSchema.safeParse(rawBody)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid location payload.' },
      { status: 400 }
    )
  }

  const d = parsed.data

  try {
    const result = await withTransaction(async (client) => {
      const opCheck = await client.query<{ id: string }>(
        'SELECT id FROM operators WHERE id = $1 FOR UPDATE',
        [d.operator_id]
      )
      if (opCheck.rows.length === 0) {
        return { status: 404 as const, error: 'Operator not found.' }
      }

      if (d.action === 'stop') {
        await client.query(
          `UPDATE operators
           SET tracking_consent = FALSE, tracking_status = 'offline', location_updated_at = NOW()
           WHERE id = $1`,
          [d.operator_id]
        )
        return { status: 200 as const, tracking_status: 'offline', tracking_consent: false }
      }

      if (typeof d.latitude !== 'number' || typeof d.longitude !== 'number') {
        return { status: 400 as const, error: 'Valid latitude and longitude are required.' }
      }

      await client.query(
        `UPDATE operators
         SET latitude = $2,
             longitude = $3,
             gps_accuracy_m = $4,
             tracking_consent = TRUE,
             tracking_status = 'live',
             location_updated_at = NOW()
         WHERE id = $1`,
        [d.operator_id, d.latitude, d.longitude, d.accuracy_m ?? null]
      )

      if (d.equipment_id) {
        await client.query(
          `UPDATE equipment
           SET latitude = $2,
               longitude = $3,
               gps_accuracy_m = $4,
               location_updated_at = NOW()
           WHERE id = $1`,
          [d.equipment_id, d.latitude, d.longitude, d.accuracy_m ?? null]
        )
      }

      await client.query(
        `INSERT INTO operator_location_updates
           (operator_id, user_id, equipment_id, job_id, latitude, longitude, accuracy_m, tracking_status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'live')`,
        [
          d.operator_id,
          user.id,
          d.equipment_id || null,
          d.job_id || null,
          d.latitude,
          d.longitude,
          d.accuracy_m ?? null,
        ]
      )

      return {
        status: 200 as const,
        tracking_status: 'live',
        tracking_consent: true,
        latitude: d.latitude,
        longitude: d.longitude,
        accuracy_m: d.accuracy_m ?? null,
      }
    })

    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status })
    }
    return NextResponse.json(result)
  } catch {
    return NextResponse.json({ error: 'Failed to update operator location.' }, { status: 500 })
  }
}
