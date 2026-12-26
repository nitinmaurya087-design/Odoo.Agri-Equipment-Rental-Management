import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { query, withTransaction } from '@/lib/db'
import { generateCode } from '@/lib/utils'

const VALID_TRANSITIONS: Record<string, string[]> = {
  draft: ['scheduled', 'assigned', 'cancelled'],
  scheduled: ['assigned', 'in_progress', 'delayed', 'cancelled'],
  assigned: ['in_progress', 'scheduled', 'cancelled'],
  in_progress: ['paused', 'completed', 'delayed', 'cancelled'],
  paused: ['in_progress', 'cancelled'],
  delayed: ['in_progress', 'completed', 'cancelled'],
  completed: [],
  cancelled: [],
}

const createSchema = z.object({
  farmer_id: z.string().uuid(),
  equipment_id: z.string().uuid(),
  operator_id: z.string().uuid().optional().nullable(),
  booking_id: z.string().uuid().optional().nullable(),
  job_date: z.string().min(1),
  work_type: z.string().min(2).max(120),
  area_covered: z.number().min(0).default(0),
  operating_hours: z.number().min(0).default(0),
  charges: z.number().min(0).default(0),
  status: z.enum(['draft', 'scheduled', 'assigned']).default('scheduled'),
})

const patchSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(['draft', 'scheduled', 'assigned', 'in_progress', 'paused', 'completed', 'delayed', 'cancelled']),
  operator_id: z.string().uuid().optional().nullable(),
  operating_hours: z.number().min(0).optional(),
  area_covered: z.number().min(0).optional(),
  notes: z.string().max(1000).optional().nullable(),
})

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const { rows } = await query('SELECT * FROM jobs ORDER BY job_date DESC, created_at DESC')
  return NextResponse.json({ data: rows })
}

export async function POST(request: Request) {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = createSchema.safeParse(body.data)
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  const d = parsed.data
  const initialStatus = d.operator_id && d.status === 'scheduled' ? 'assigned' : d.status
  const params = [
    generateCode('JOB'),
    d.booking_id || null,
    d.farmer_id,
    d.equipment_id,
    d.operator_id || null,
    d.job_date,
    d.work_type,
    d.area_covered,
    d.operating_hours,
    d.charges,
    initialStatus,
  ]
  const insertSql = `INSERT INTO jobs (job_code, booking_id, farmer_id, equipment_id, operator_id, job_date, work_type, area_covered, operating_hours, charges, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`
  let rows
  try {
    ;({ rows } = await query(insertSql, params))
  } catch (err) {
    // Graceful compatibility if migration 005_jobs_status_lifecycle.sql has not yet been applied
    const pgCode = (err as { code?: string } | null)?.code
    if (pgCode === '23514' && initialStatus === 'assigned') {
      params[10] = 'scheduled'
      ;({ rows } = await query(insertSql, params))
    } else {
      return NextResponse.json({ error: 'Failed to create field operation.' }, { status: 500 })
    }
  }
  return NextResponse.json({ data: rows[0] }, { status: 201 })
}

export async function PATCH(request: Request) {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = patchSchema.safeParse(body.data)
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  const d = parsed.data

  const result = await withTransaction(async (client) => {
    const existing = await client.query<{ status: string }>(
      'SELECT status FROM jobs WHERE id = $1 FOR UPDATE',
      [d.id]
    )
    if (existing.rows.length === 0) return { status: 404 as const, error: 'Field operation not found.' }
    const currentStatus = existing.rows[0].status
    if (currentStatus !== d.status) {
      const allowed = VALID_TRANSITIONS[currentStatus] || []
      if (!allowed.includes(d.status)) {
        return {
          status: 409 as const,
          error: `Invalid status transition from "${currentStatus}" to "${d.status}".`,
        }
      }
    }

    const updated = await client.query(
      `UPDATE jobs
       SET status = $2,
           operator_id = COALESCE($3, operator_id),
           operating_hours = COALESCE($4, operating_hours),
           area_covered = COALESCE($5, area_covered),
           notes = COALESCE($6, notes),
           started_at = CASE WHEN $2 = 'in_progress' THEN COALESCE(started_at, NOW()) ELSE started_at END,
           completed_at = CASE WHEN $2 = 'completed' THEN COALESCE(completed_at, NOW()) ELSE completed_at END,
           eligible_for_invoice = CASE WHEN $2 = 'completed' THEN TRUE ELSE eligible_for_invoice END,
           updated_at = NOW()
       WHERE id = $1 RETURNING *`,
      [d.id, d.status, d.operator_id ?? null, d.operating_hours ?? null, d.area_covered ?? null, d.notes ?? null]
    )
    return { status: 200 as const, data: updated.rows[0] }
  })

  if ('error' in result) {
    return NextResponse.json({ error: result.error }, { status: result.status })
  }

  // Requirement #17: Auto-create Straw Reaper follow-up after completed Combine Harvester jobs
  const job = result.data as {
    farmer_id?: string | null
    booking_id?: string | null
    job_date?: string | null
    work_type?: string | null
    job_code?: string | null
  }
  if (
    d.status === 'completed' &&
    job?.farmer_id &&
    /harvest|combine/i.test(String(job.work_type || ''))
  ) {
    try {
      await query(
        `INSERT INTO straw_reaper_followups (
           farmer_id, last_booking_id, last_booking_date, follow_up_status, next_follow_up_date, outcome_notes
         ) VALUES ($1,$2,$3,'pending',CURRENT_DATE + 2,$4)
         ON CONFLICT (farmer_id, last_booking_id) DO NOTHING`,
        [
          job.farmer_id,
          job.booking_id || null,
          job.job_date || null,
          `Auto-suggested after harvester job ${job.job_code || d.id}`,
        ]
      )
    } catch {
      // Never block job completion if optional follow-up insert fails
    }
  }

  return NextResponse.json({ data: result.data })
}
