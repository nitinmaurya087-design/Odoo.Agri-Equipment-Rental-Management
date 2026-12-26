import fs from 'node:fs'
import path from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  DEFAULT_R2_MAX_MONTHLY_UPLOADS,
  DEFAULT_R2_MAX_TOTAL_BYTES,
  checkUploadBudget,
  recordReservedUpload,
  resetStorageBudgetStateForTests,
} from '../storage-budget'

describe('Cloudflare R2 storage sign route security', () => {
  const src = fs.readFileSync(
    path.resolve(process.cwd(), 'src/app/api/storage/sign/route.ts'),
    'utf8'
  )

  it('enforces authentication, privileged roles, and honest 503 when unconfigured', () => {
    expect(src).toContain('requireAuth()')
    expect(src).toContain('PRIVILEGED_ROLES')
    expect(src).toContain('status: 403')
    expect(src).toContain('isR2Configured()')
    expect(src).toContain('status: 503')
  })

  it('validates upload MIME allowlist, 10 MB max size, traversal, and supports delete', () => {
    expect(src).toContain('ALLOWED_UPLOAD_CONTENT_TYPES')
    expect(src).toContain("'image/jpeg'")
    expect(src).toContain("'application/pdf'")
    expect(src).toContain('MAX_UPLOAD_BYTES = 10 * 1024 * 1024')
    expect(src).toContain("path.includes('..')")
    expect(src).toContain('deleteStorageObject(bucket, path)')
  })

  it('enforces strict free-tier upload budget cap before signing upload URLs', () => {
    expect(src).toContain('checkUploadBudget(reservedBytes)')
    expect(src).toContain('sizeBytes ?? MAX_UPLOAD_BYTES')
    expect(src).toContain('recordReservedUpload(reservedBytes)')
    expect(src.indexOf('checkUploadBudget(reservedBytes)')).toBeLessThan(
      src.indexOf('await createSignedUploadUrl(')
    )
  })
})

describe('Cloudflare R2 free-tier usage budget', () => {
  beforeEach(() => {
    resetStorageBudgetStateForTests(new Date('2026-12-01T00:00:00Z'))
  })

  it('uses conservative free-tier defaults below 10 GB and 1M Class A ops', () => {
    expect(DEFAULT_R2_MAX_TOTAL_BYTES).toBe(9 * 1024 * 1024 * 1024)
    expect(DEFAULT_R2_MAX_MONTHLY_UPLOADS).toBe(500_000)
  })

  it('blocks uploads with 503 when R2_UPLOADS_ENABLED is false', () => {
    const res = checkUploadBudget(1024, { R2_UPLOADS_ENABLED: 'false' })
    expect(res.allowed).toBe(false)
    expect(res.status).toBe(503)
  })

  it('blocks uploads with 429 when storage byte limit would be exceeded', () => {
    const env = {
      R2_MAX_TOTAL_BYTES: '1000',
      R2_TRACKED_STORAGE_BYTES: '800',
    }
    const ok = checkUploadBudget(200, env)
    expect(ok.allowed).toBe(true)
    expect(ok.remainingBytes).toBe(0)

    const blocked = checkUploadBudget(201, env)
    expect(blocked.allowed).toBe(false)
    expect(blocked.status).toBe(429)
  })

  it('blocks uploads with 429 when monthly upload count reaches limit and resets next month', () => {
    const env = { R2_MAX_MONTHLY_UPLOADS: '2' }
    const dec = new Date('2026-12-15T00:00:00Z')
    recordReservedUpload(100, dec)
    recordReservedUpload(100, dec)

    const blocked = checkUploadBudget(100, env, dec)
    expect(blocked.allowed).toBe(false)
    expect(blocked.status).toBe(429)
    expect(blocked.remainingUploads).toBe(0)

    const jan = new Date('2027-01-01T00:00:00Z')
    const reset = checkUploadBudget(100, env, jan)
    expect(reset.allowed).toBe(true)
    expect(reset.remainingUploads).toBe(1)
  })
})
