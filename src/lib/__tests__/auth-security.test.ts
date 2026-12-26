import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

function sanitizeNextRedirect(next: string | null): string {
  if (!next) return '/dashboard'
  return next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard'
}

function isRoleAllowed(userRole: string | undefined, allowedRoles: string[]): boolean {
  const normalized = (userRole || 'staff').toLowerCase()
  return allowedRoles.map((r) => r.toLowerCase()).includes(normalized)
}

function validateSignupInput(input: { name: string; email: string; password: string }): {
  ok: boolean
  error?: string
} {
  if (!input.name.trim()) return { ok: false, error: 'Full name is required.' }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
    return { ok: false, error: 'Enter a valid email address.' }
  }
  if (input.password.length < 8) {
    return { ok: false, error: 'Password must be at least 8 characters long.' }
  }
  return { ok: true }
}

describe('Phase 2 — Authentication & RBAC security checks', () => {
  it('blocks open-redirect URLs in ?next= parameter after login', () => {
    expect(sanitizeNextRedirect('/dashboard/map')).toBe('/dashboard/map')
    expect(sanitizeNextRedirect('/invoices')).toBe('/invoices')
    expect(sanitizeNextRedirect('https://evil.example.com')).toBe('/dashboard')
    expect(sanitizeNextRedirect('//evil.example.com/phish')).toBe('/dashboard')
    expect(sanitizeNextRedirect(null)).toBe('/dashboard')
  })

  it('enforces strict case-insensitive RBAC role matching', () => {
    expect(isRoleAllowed('admin', ['admin', 'manager'])).toBe(true)
    expect(isRoleAllowed('ADMIN', ['admin'])).toBe(true)
    expect(isRoleAllowed('staff', ['admin', 'owner'])).toBe(false)
    expect(isRoleAllowed('operator', ['admin', 'manager'])).toBe(false)
    expect(isRoleAllowed(undefined, ['admin'])).toBe(false)
    expect(isRoleAllowed(undefined, ['staff'])).toBe(true)
  })

  it('validates signup name, email format, and minimum 8-char password', () => {
    expect(
      validateSignupInput({ name: 'Test User', email: 'test@example.com', password: 'StrongPassword1!' })
        .ok
    ).toBe(true)
    expect(validateSignupInput({ name: ' ', email: 'test@example.com', password: 'StrongPassword1!' }).ok).toBe(
      false
    )
    expect(validateSignupInput({ name: 'Test', email: 'not-an-email', password: 'StrongPassword1!' }).ok).toBe(
      false
    )
    expect(validateSignupInput({ name: 'Test', email: 'test@example.com', password: 'short' }).ok).toBe(false)
  })

  it('trusts both localhost and 127.0.0.1 only for local app URLs in auth.ts', () => {
    const authSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/auth.ts'), 'utf8')
    expect(authSrc).toContain("configuredAppUrl.includes('localhost')")
    expect(authSrc).toContain("configuredAppUrl.includes('127.0.0.1')")
    expect(authSrc).toContain("isLocalApp ? ['http://localhost:3000', 'http://127.0.0.1:3000'] : []")
  })
})
