import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { query } from '@/lib/db'

const STALE_AFTER_MS = 2 * 60 * 1000 // 2 minutes

const updateMyLocationSchema = z.object({
  action: z.enum(['update', 'stop']).default('update'),
  latitude: z.number().finite().min(-90).max(90).optional(),
  longitude: z.number().finite().min(-180).max(180).optional(),
  accuracy_m: z.number().finite().min(0).max(50000).optional(),
})

/**
 * GET /api/map/my-location
 * Returns ONLY the authenticated user's own latest location row.
 */
export async function GET() {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse || !user) return errorResponse!

  try {
    const { rows } = await query<{
      user_id: string
      latitude: number
      longitude: number
      accuracy_m: number | null
      tracking_status: 'live' | 'stale' | 'offline'
      updated_at: string
    }>(
      `SELECT user_id, latitude, longitude, accuracy_m, tracking_status, updated_at
       FROM user_live_locations
       WHERE user_id = $1`,
      [user.id]
    )

    if (rows.length === 0) {
      return NextResponse.json({ data: null })
    }

    const row = rows[0]
    const ageMs = Date.now() - new Date(row.updated_at).getTime()
    const isStale = ageMs > STALE_AFTER_MS
    const effectiveStatus =
      row.tracking_status === 'offline' ? 'offline' : isStale ? 'stale' : 'live'

    return NextResponse.json({
      data: {
        latitude: Number(row.latitude),
        longitude: Number(row.longitude),
        accuracy_m: row.accuracy_m !== null ? Number(row.accuracy_m) : null,
        tracking_status: effectiveStatus,
        is_stale: isStale,
        updated_at: row.updated_at,
      },
    })
  } catch {
    return NextResponse.json({ error: 'Live location table unavailable. Run migration 008.' }, { status: 503 })
  }
}

/**
 * POST /api/map/my-location
 * Upserts ONLY the authenticated user's own latest location (1 row per user).
 * Rejects unauthenticated requests (401) and invalid coordinates (400).
 * Users can NEVER overwrite another user's location because user_id comes strictly from session.
 */
export async function POST(request: Request) {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse || !user) return errorResponse!

  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = updateMyLocationSchema.safeParse(body.data)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid location payload.' },
      { status: 400 }
    )
  }

  const d = parsed.data

  try {
    if (d.action === 'stop') {
      await query(
        `UPDATE user_live_locations
         SET tracking_status = 'offline', updated_at = NOW()
         WHERE user_id = $1`,
        [user.id]
      )
      return NextResponse.json({ tracking_status: 'offline' })
    }

    if (typeof d.latitude !== 'number' || typeof d.longitude !== 'number') {
      return NextResponse.json({ error: 'Valid latitude and longitude are required.' }, { status: 400 })
    }

    const { rows } = await query<{
      latitude: number
      longitude: number
      accuracy_m: number | null
      tracking_status: string
      updated_at: string
    }>(
      `INSERT INTO user_live_locations (user_id, latitude, longitude, accuracy_m, tracking_status, updated_at)
       VALUES ($1, $2, $3, $4, 'live', NOW())
       ON CONFLICT (user_id) DO UPDATE SET
         latitude = EXCLUDED.latitude,
         longitude = EXCLUDED.longitude,
         accuracy_m = EXCLUDED.accuracy_m,
         tracking_status = 'live',
         updated_at = NOW()
       RETURNING latitude, longitude, accuracy_m, tracking_status, updated_at`,
      [user.id, d.latitude, d.longitude, d.accuracy_m ?? null]
    )

    return NextResponse.json({ data: rows[0] })
  } catch {
    return NextResponse.json({ error: 'Failed to save your live location.' }, { status: 500 })
  }
}
