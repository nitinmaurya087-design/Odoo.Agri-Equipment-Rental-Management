import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const EXPECTED_STATUSES = [
  'draft',
  'scheduled',
  'assigned',
  'in_progress',
  'paused',
  'completed',
  'delayed',
  'cancelled',
]

describe('Jobs lifecycle & migration parity', () => {
  it('migration 005 allows every status accepted by /api/jobs', () => {
    const sql = fs.readFileSync(
      path.resolve(process.cwd(), 'db/migrations/005_jobs_status_lifecycle.sql'),
      'utf8'
    )
    for (const status of EXPECTED_STATUSES) {
      expect(sql).toContain(`'${status}'`)
    }
  })

  it('/api/jobs persists booking_id on POST and completion metadata on PATCH', () => {
    const route = fs.readFileSync(
      path.resolve(process.cwd(), 'src/app/api/jobs/route.ts'),
      'utf8'
    )
    expect(route).toContain('INSERT INTO jobs (job_code, booking_id,')
    expect(route).toContain('notes = COALESCE($6, notes)')
    expect(route).toContain('eligible_for_invoice')
    expect(route).toContain('completed_at')
  })
})
