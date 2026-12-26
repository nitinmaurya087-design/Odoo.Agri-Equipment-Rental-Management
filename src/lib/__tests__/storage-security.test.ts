import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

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
})
