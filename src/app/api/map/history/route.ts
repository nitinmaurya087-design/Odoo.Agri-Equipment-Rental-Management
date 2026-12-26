import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { query } from '@/lib/db'

const querySchema = z.object({
  operator_id: z.string().uuid(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
})

const PRIVILEGED_ROLES = new Set(['admin', 'super_admin', 'manager', 'staff', 'dispatcher'])

export async function GET(request: Request) {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse || !user) return errorResponse!

  const url = new URL(request.url)
  const parsed = querySchema.safeParse({
    operator_id: url.searchParams.get('operator_id'),
    limit: url.searchParams.get('limit') ?? 50,
  })
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Valid operator_id UUID is required.' },
      { status: 400 }
    )
  }

  const { operator_id, limit } = parsed.data
  const role = String((user as { role?: string }).role || '').toLowerCase()
  const isPrivileged = PRIVILEGED_ROLES.has(role)

  try {
    const res = await query<{
      id: string
      operator_id: string
      user_id: string
      equipment_id: string | null
      job_id: string | null
      latitude: number
      longitude: number
      accuracy_m: number | null
      tracking_status: string
      recorded_at: string
    }>(
      `SELECT id, operator_id, user_id, equipment_id, job_id,
              latitude, longitude, accuracy_m, tracking_status, recorded_at
       FROM operator_location_updates
       WHERE operator_id = $1
         ${isPrivileged ? '' : 'AND user_id = $3'}
       ORDER BY recorded_at DESC
       LIMIT $2`,
      isPrivileged ? [operator_id, limit] : [operator_id, limit, user.id]
    )

    if (!isPrivileged && res.rows.length === 0) {
      return NextResponse.json(
        { error: 'Forbidden or no location history owned by this account.' },
        { status: 403 }
      )
    }

    return NextResponse.json({
      operator_id,
      count: res.rows.length,
      data: res.rows,
    })
  } catch (err) {
    const msg = err instanceof Error ? err.message : ''
    if (msg.includes('operator_location_updates') && msg.includes('does not exist')) {
      return NextResponse.json(
        {
          error: 'Location history table not migrated yet. Apply db/migrations/003_map_gps.sql.',
          migrationRequired: 'db/migrations/003_map_gps.sql',
        },
        { status: 503 }
      )
    }
    return NextResponse.json({ error: 'Failed to load location history.' }, { status: 500 })
  }
}
