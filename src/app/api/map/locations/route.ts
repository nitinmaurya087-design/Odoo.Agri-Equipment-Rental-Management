import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/api/auth'
import { query } from '@/lib/db'
import { getTrackingFreshness } from '@/lib/geo'

export interface MapMarkerRecord {
  id: string
  kind: 'equipment' | 'operator' | 'farmer' | 'job' | 'field'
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

export async function GET() {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse || !user) return errorResponse!

  try {
    const [equipRes, opRes, farmerRes, jobRes] = await Promise.all([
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
        job_code: string
        status: string
        latitude: number | null
        longitude: number | null
        scheduled_date: string | null
      }>(
        `SELECT id, job_code, status, latitude, longitude, scheduled_date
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
      ...opRes.rows.map((o) => ({
        id: o.id,
        kind: 'operator' as const,
        title: o.full_name,
        subtitle: o.tracking_consent ? 'Location sharing enabled' : 'Location sharing off',
        status: o.status,
        // Strictly enforce privacy: never return operator coordinates unless consent is enabled
        latitude: o.tracking_consent ? o.latitude : null,
        longitude: o.tracking_consent ? o.longitude : null,
        accuracy_m: o.tracking_consent ? o.gps_accuracy_m : null,
        updated_at: o.tracking_consent ? o.location_updated_at : null,
        freshness: getTrackingFreshness(o.location_updated_at, o.tracking_consent),
        href: '/operators',
      })),
      ...farmerRes.rows.map((f) => ({
        id: f.id,
        kind: 'farmer' as const,
        title: f.full_name,
        subtitle: f.village_name || 'No village set',
        status: 'registered',
        latitude: f.latitude,
        longitude: f.longitude,
        href: '/farmers',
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
