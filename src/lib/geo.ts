export type MapBaseStyle = 'osm' | 'satellite' | 'hybrid' | 'terrain'
export type GpsState =
  | 'permission_required'
  | 'connecting'
  | 'active'
  | 'unavailable'
  | 'denied'
  | 'stopped'

export type TrackingFreshness = 'live' | 'stale' | 'offline' | 'unavailable'

export interface Coordinates {
  latitude: number
  longitude: number
}

export function isValidLatitude(lat: unknown): lat is number {
  return typeof lat === 'number' && Number.isFinite(lat) && lat >= -90 && lat <= 90
}

export function isValidLongitude(lng: unknown): lng is number {
  return typeof lng === 'number' && Number.isFinite(lng) && lng >= -180 && lng <= 180
}

export function isValidCoordinates(lat: unknown, lng: unknown): boolean {
  return isValidLatitude(lat) && isValidLongitude(lng)
}

/**
 * Computes great-circle distance in kilometers between two real coordinates using Haversine.
 */
export function haversineDistanceKm(a: Coordinates, b: Coordinates): number {
  const R = 6371
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(b.latitude - a.latitude)
  const dLng = toRad(b.longitude - a.longitude)
  const sinLat = Math.sin(dLat / 2)
  const sinLng = Math.sin(dLng / 2)
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * sinLng * sinLng
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)))
  return Math.round(R * c * 100) / 100
}

/**
 * Derives honest fleet tracking freshness from the latest server timestamp.
 * Live: <= 2 min, Stale: 2–15 min, Offline: > 15 min or consent off.
 */
export function getTrackingFreshness(
  updatedAt: string | Date | null | undefined,
  consent: boolean,
  nowMs: number = Date.now()
): TrackingFreshness {
  if (!consent || !updatedAt) return 'unavailable'
  const ts = typeof updatedAt === 'string' ? new Date(updatedAt).getTime() : updatedAt.getTime()
  if (Number.isNaN(ts)) return 'unavailable'
  const ageMs = nowMs - ts
  if (ageMs <= 2 * 60 * 1000) return 'live'
  if (ageMs <= 15 * 60 * 1000) return 'stale'
  return 'offline'
}

/**
 * Generates a GeoJSON Polygon circle approximating GPS accuracy radius (meters).
 */
export function createAccuracyCirclePolygon(
  center: Coordinates,
  radiusMeters: number,
  steps = 48
): GeoJSON.Feature<GeoJSON.Polygon> {
  const coords: [number, number][] = []
  const earthRadius = 6378137
  const latRad = (center.latitude * Math.PI) / 180
  const dLat = radiusMeters / earthRadius
  const dLng = radiusMeters / (earthRadius * Math.max(0.01, Math.cos(latRad)))

  for (let i = 0; i <= steps; i++) {
    const theta = (i / steps) * 2 * Math.PI
    const lat = center.latitude + (dLat * Math.sin(theta) * 180) / Math.PI
    const lng = center.longitude + (dLng * Math.cos(theta) * 180) / Math.PI
    coords.push([lng, lat])
  }

  return {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'Polygon',
      coordinates: [coords],
    },
  }
}

export const MAP_TILE_PROVIDERS = {
  osm: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  satellite:
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
  hybridRoads:
    'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
  hybridLabels:
    'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
  terrain: 'https://tile.opentopomap.org/{z}/{x}/{y}.png',
  terrainDem: 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
} as const
