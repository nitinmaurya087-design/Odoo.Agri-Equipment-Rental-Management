import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/api/auth'
import { query } from '@/lib/db'
import { getTrackingFreshness } from '@/lib/geo'

export interface MapMarkerRecord {
  id: string
  kind: 'equipment' | 'operator' | 'farmer' | 'booking' | 'job' | 'field'
  title: string
  subtitle: string
  status: string
  latitude: number | null
  longitude: number | null
  accuracy_m?: number | null
  updated_at?: string | null
  freshness?: 'live' | 'stale' | 'offline' | 'unavailable'
  href: string
}

const PRIVILEGED_ROLES = new Set(['admin', 'super_admin', 'manager', 'staff', 'dispatcher'])

export async function GET() {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse || !user) return errorResponse!

  const userRole = String((user as { role?: string }).role || '').toLowerCase()
  const canViewPrivateCoords = PRIVILEGED_ROLES.has(userRole)

  try {
    const [equipRes, opRes, farmerRes, bookingRes, jobRes] = await Promise.all([
      query<{
        id: string
        name: string
        category: string
        status: string
        location: string | null
        latitude: number | null
        longitude: number | null
        gps_accuracy_m: number | null
        location_updated_at: string | null
      }>(
        `SELECT id, name, category, status, location, latitude, longitude, gps_accuracy_m, location_updated_at
         FROM equipment
         ORDER BY name ASC
         LIMIT 200`
      ),
      query<{
        id: string
        full_name: string
        status: string
        latitude: number | null
        longitude: number | null
        gps_accuracy_m: number | null
        tracking_consent: boolean
        location_updated_at: string | null
      }>(
        `SELECT id, full_name, status, latitude, longitude, gps_accuracy_m, tracking_consent, location_updated_at
         FROM operators
         ORDER BY full_name ASC
         LIMIT 200`
      ),
      query<{
        id: string
        full_name: string
        village_name: string | null
        latitude: number | null
        longitude: number | null
      }>(
        `SELECT f.id, f.full_name, v.name AS village_name, f.latitude, f.longitude
         FROM farmers f
         LEFT JOIN villages v ON v.id = f.village_id
         ORDER BY f.full_name ASC
         LIMIT 200`
      ),
      query<{
        id: string
        booking_code: string
        status: string
        farmer_name: string | null
        equipment_name: string | null
        latitude: number | null
        longitude: number | null
        start_datetime: string | null
      }>(
        `SELECT b.id, b.booking_code, b.status,
                f.full_name AS farmer_name,
                e.name AS equipment_name,
                COALESCE(fl.latitude, f.latitude) AS latitude,
                COALESCE(fl.longitude, f.longitude) AS longitude,
                b.start_datetime
         FROM bookings b
         LEFT JOIN farmers f ON f.id = b.farmer_id
         LEFT JOIN fields fl ON fl.id = b.field_id
         LEFT JOIN equipment e ON e.id = b.equipment_id
         ORDER BY b.created_at DESC
         LIMIT 200`
      ),
      query<{
        id: string
        job_code: string
        status: string
        latitude: number | null
        longitude: number | null
        scheduled_date: string | null
      }>(
        `SELECT id, job_code, status, latitude, longitude, job_date AS scheduled_date
         FROM jobs
         ORDER BY created_at DESC
         LIMIT 200`
      ),
    ])

    const markers: MapMarkerRecord[] = [
      ...equipRes.rows.map((e) => ({
        id: e.id,
        kind: 'equipment' as const,
        title: e.name,
        subtitle: e.location || e.category,
        status: e.status,
        latitude: e.latitude,
        longitude: e.longitude,
        accuracy_m: e.gps_accuracy_m,
        updated_at: e.location_updated_at,
        href: '/equipment',
      })),
      ...opRes.rows.map((o) => {
        const allowCoords = o.tracking_consent && canViewPrivateCoords
        return {
          id: o.id,
          kind: 'operator' as const,
          title: o.full_name,
          subtitle: o.tracking_consent ? 'Location sharing enabled' : 'Location sharing off',
          status: o.status,
          // Strictly enforce privacy: never return operator coordinates unless consent is enabled
          latitude: allowCoords ? o.latitude : null,
          longitude: allowCoords ? o.longitude : null,
          accuracy_m: allowCoords ? o.gps_accuracy_m : null,
          updated_at: allowCoords ? o.location_updated_at : null,
          freshness: getTrackingFreshness(o.location_updated_at, o.tracking_consent),
          href: '/operators',
        }
      }),
      ...farmerRes.rows.map((f) => ({
        id: f.id,
        kind: 'farmer' as const,
        title: f.full_name,
        subtitle: f.village_name || 'No village set',
        status: 'registered',
        // Protect private customer coordinates for non-privileged roles
        latitude: canViewPrivateCoords ? f.latitude : null,
        longitude: canViewPrivateCoords ? f.longitude : null,
        href: '/farmers',
      })),
      ...bookingRes.rows.map((b) => ({
        id: b.id,
        kind: 'booking' as const,
        title: b.booking_code,
        subtitle: [b.equipment_name, b.farmer_name].filter(Boolean).join(' · ') || 'Booking',
        status: b.status,
        latitude: canViewPrivateCoords ? b.latitude : null,
        longitude: canViewPrivateCoords ? b.longitude : null,
        updated_at: b.start_datetime,
        href: '/bookings',
      })),
      ...jobRes.rows.map((j) => ({
        id: j.id,
        kind: 'job' as const,
        title: j.job_code,
        subtitle: j.scheduled_date ? `Scheduled ${j.scheduled_date}` : 'Field job',
        status: j.status,
        latitude: j.latitude,
        longitude: j.longitude,
        href: '/jobs',
      })),
    ]

    return NextResponse.json({
      data: markers,
      withCoordinates: markers.filter((m) => m.latitude !== null && m.longitude !== null).length,
      withoutCoordinates: markers.filter((m) => m.latitude === null || m.longitude === null).length,
      privateCoordsVisible: canViewPrivateCoords,
    })
  } catch (err) {
    const msg = err instanceof Error ? err.message : ''
    if (msg.includes('column') && msg.includes('does not exist')) {
      return NextResponse.json(
        {
          error: 'Map GPS columns not migrated yet. Apply db/migrations/003_map_gps.sql safely.',
          migrationRequired: 'db/migrations/003_map_gps.sql',
        },
        { status: 503 }
      )
    }
    return NextResponse.json({ error: 'Failed to load map locations.' }, { status: 500 })
  }
}
