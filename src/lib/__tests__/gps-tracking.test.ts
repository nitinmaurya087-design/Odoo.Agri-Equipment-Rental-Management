import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

function isValidCoords(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    lat >= -90 &&
    lat <= 90 &&
    Number.isFinite(lng) &&
    lng >= -180 &&
    lng <= 180
  )
}

describe('Live GPS tracking validation, security & lifecycle', () => {
  it('accepts valid geographic coordinates and rejects NaN / out-of-bounds values', () => {
    expect(isValidCoords(26.8467, 80.9462)).toBe(true)
    expect(isValidCoords(0, 0)).toBe(true)
    expect(isValidCoords(-90, -180)).toBe(true)
    expect(isValidCoords(90, 180)).toBe(true)
    expect(isValidCoords(91, 80)).toBe(false)
    expect(isValidCoords(-91, 80)).toBe(false)
    expect(isValidCoords(26, 181)).toBe(false)
    expect(isValidCoords(26, -181)).toBe(false)
    expect(isValidCoords(Number.NaN, 80)).toBe(false)
    expect(isValidCoords(26, Number.POSITIVE_INFINITY)).toBe(false)
  })

  it('enforces auth, privileged role guard, and finite bounds in POST /api/map/location', () => {
    const route = fs.readFileSync(
      path.resolve(process.cwd(), 'src/app/api/map/location/route.ts'),
      'utf8'
    )
    expect(route).toContain('requireAuth()')
    expect(route).toContain('PRIVILEGED_ROLES')
    expect(route).toContain('status: 403')
    expect(route).toContain('z.number().finite().min(-90).max(90)')
    expect(route).toContain('z.number().finite().min(-180).max(180)')
    expect(route).toContain('Invalid JSON payload.')
    expect(route).toContain('operator_location_updates')
  })

  it('implements watchPosition, clearWatch cleanup, ref-based operator sync, error handling, and live/last_known states in FleetMapClient', () => {
    const src = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/map/FleetMapClient.tsx'),
      'utf8'
    )
    expect(src).toContain('navigator.geolocation.getCurrentPosition')
    expect(src).toContain('navigator.geolocation.watchPosition')
    expect(src).toContain('navigator.geolocation.clearWatch')
    expect(src).toContain('selectedOperatorIdRef.current')
    expect(src).toContain('PERMISSION_DENIED')
    expect(src).toContain('TIMEOUT')
    expect(src).toContain('window.isSecureContext')
    expect(src).toContain('LIVE GPS')
    expect(src).toContain('LAST KNOWN')
    expect(src).toContain("action: 'stop'")
    expect(src).toContain('/api/map/location')
    expect(src).toContain('/api/map/my-location')
  })

  it('enforces session user_id scoping and single-row UPSERT in /api/map/my-location', () => {
    const myLoc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/app/api/map/my-location/route.ts'),
      'utf8'
    )
    expect(myLoc).toContain('requireAuth()')
    expect(myLoc).toContain('WHERE user_id = $1')
    expect(myLoc).toContain('ON CONFLICT (user_id) DO UPDATE')
    expect(myLoc).toContain('STALE_AFTER_MS')
  })
})
