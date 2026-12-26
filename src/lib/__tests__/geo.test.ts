import { describe, expect, it } from 'vitest'
import {
  createAccuracyCirclePolygon,
  getTrackingFreshness,
  haversineDistanceKm,
  isValidCoordinates,
} from '../geo'

describe('geo utilities', () => {
  it('validates latitude and longitude bounds strictly', () => {
    expect(isValidCoordinates(26.926, 81.183)).toBe(true)
    expect(isValidCoordinates(-90, 180)).toBe(true)
    expect(isValidCoordinates(91, 81)).toBe(false)
    expect(isValidCoordinates(26, -181)).toBe(false)
    expect(isValidCoordinates(NaN, 80)).toBe(false)
    expect(isValidCoordinates('26', '80')).toBe(false)
  })

  it('computes realistic Haversine distance between Lucknow and Barabanki (~28 km)', () => {
    const dist = haversineDistanceKm(
      { latitude: 26.8467, longitude: 80.9462 },
      { latitude: 26.9268, longitude: 81.1834 }
    )
    expect(dist).toBeGreaterThan(20)
    expect(dist).toBeLessThan(35)
    expect(
      haversineDistanceKm(
        { latitude: 26.8467, longitude: 80.9462 },
        { latitude: 26.8467, longitude: 80.9462 }
      )
    ).toBe(0)
  })

  it('classifies tracking freshness honestly based on consent and timestamp age', () => {
    const now = Date.parse('2026-12-26T10:00:00.000Z')
    expect(getTrackingFreshness('2026-12-26T09:59:30.000Z', false, now)).toBe('unavailable')
    expect(getTrackingFreshness(null, true, now)).toBe('unavailable')
    expect(getTrackingFreshness('2026-12-26T09:59:00.000Z', true, now)).toBe('live')
    expect(getTrackingFreshness('2026-12-26T09:50:00.000Z', true, now)).toBe('stale')
    expect(getTrackingFreshness('2026-12-26T09:30:00.000Z', true, now)).toBe('offline')
  })

  it('builds a closed GeoJSON accuracy circle polygon', () => {
    const poly = createAccuracyCirclePolygon({ latitude: 26.926, longitude: 81.183 }, 100, 16)
    expect(poly.geometry.type).toBe('Polygon')
    const ring = poly.geometry.coordinates[0]
    expect(ring.length).toBe(17)
    expect(ring[0]).toEqual(ring[ring.length - 1])
  })
})
