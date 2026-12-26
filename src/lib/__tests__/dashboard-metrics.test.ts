import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

describe('Dashboard live metrics (PostgreSQL, no legacy Supabase)', () => {
  it('does not contain legacy Supabase error strings or client imports', () => {
    const dashboardSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/app/(admin)/dashboard/page.tsx'),
      'utf8'
    )
    expect(dashboardSrc.toLowerCase()).not.toContain('supabase')
    expect(dashboardSrc).not.toContain('createClient')
  })

  it('fetches live overview with same-origin credentials and handles 401 cleanly', () => {
    const dashboardSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/app/(admin)/dashboard/page.tsx'),
      'utf8'
    )
    expect(dashboardSrc).toContain('/api/dashboard/overview?season=')
    expect(dashboardSrc).toContain("credentials: 'same-origin'")
    expect(dashboardSrc).toContain("cache: 'no-store'")
    expect(dashboardSrc).toContain('res.status === 401')
    expect(dashboardSrc).toContain("router.replace('/login?next=%2Fdashboard')")
  })
})
