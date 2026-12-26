import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import {
  isValidCoordinates,
  isValidLatitude,
  isValidLongitude,
  getTrackingFreshness,
  haversineDistanceKm,
} from '../geo'

const locationUpdateSchema = z.object({
  operator_id: z.string().uuid(),
  equipment_id: z.string().uuid().optional().nullable(),
  job_id: z.string().uuid().optional().nullable(),
  action: z.enum(['update', 'start', 'stop']).default('update'),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  accuracy_m: z.number().min(0).max(50000).optional(),
})

describe('Map API validation & privacy rules', () => {
  it('accepts valid India GPS coordinates', () => {
    expect(isValidCoordinates(26.8467, 80.9462)).toBe(true)
    const parsed = locationUpdateSchema.safeParse({
      operator_id: '11111111-1111-4111-8111-111111111111',
      action: 'update',
      latitude: 26.8467,
      longitude: 80.9462,
      accuracy_m: 12,
    })
    expect(parsed.success).toBe(true)
  })

  it('rejects out-of-range latitude/longitude and negative accuracy', () => {
    expect(isValidLatitude(91)).toBe(false)
    expect(isValidLatitude(-95)).toBe(false)
    expect(isValidLongitude(185)).toBe(false)
    expect(isValidLongitude(-200)).toBe(false)

    expect(
      locationUpdateSchema.safeParse({
        operator_id: '11111111-1111-4111-8111-111111111111',
        latitude: 120,
        longitude: 80,
      }).success
    ).toBe(false)

    expect(
      locationUpdateSchema.safeParse({
        operator_id: '11111111-1111-4111-8111-111111111111',
        latitude: 26.8,
        longitude: 80.9,
        accuracy_m: -5,
      }).success
    ).toBe(false)
  })

  it('enforces stop action without requiring coordinates', () => {
    const parsed = locationUpdateSchema.safeParse({
      operator_id: '11111111-1111-4111-8111-111111111111',
      action: 'stop',
    })
    expect(parsed.success).toBe(true)
  })

  it('marks operator tracking unavailable when consent is false', () => {
    const freshTimestamp = new Date().toISOString()
    expect(getTrackingFreshness(freshTimestamp, false)).toBe('unavailable')
    expect(getTrackingFreshness(freshTimestamp, true)).toBe('live')
  })

  it('computes accurate non-zero Haversine distance between distinct points', () => {
    const dist = haversineDistanceKm(
      { latitude: 26.8467, longitude: 80.9462 }, // Lucknow
      { latitude: 28.6139, longitude: 77.209 } // Delhi
    )
    expect(dist).toBeGreaterThan(400)
    expect(dist).toBeLessThan(450)
  })
})
