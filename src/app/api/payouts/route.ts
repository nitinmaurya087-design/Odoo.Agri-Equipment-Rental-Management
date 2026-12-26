import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { query, withTransaction } from '@/lib/db'
import { generateCode } from '@/lib/utils'

const schema = z.object({
  operator_id: z.string().uuid(),
  period_start: z.string().min(1),
  period_end: z.string().min(1),
  rate_type: z.enum(['hourly', 'per_job']),
  rate_amount: z.number().min(0),
})

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const { rows } = await query('SELECT * FROM operator_payouts ORDER BY created_at DESC')
  return NextResponse.json({ data: rows })
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse || !user) return errorResponse!
  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = schema.safeParse(body.data)
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  const d = parsed.data

  const jobs = await query<{ id: string; operating_hours: string }>(
    `SELECT j.id, j.operating_hours FROM jobs j
     LEFT JOIN operator_payout_items opi ON opi.job_id = j.id
     WHERE j.operator_id = $1 AND j.status = 'completed' AND j.job_date >= $2 AND j.job_date <= $3 AND opi.id IS NULL`,
    [d.operator_id, d.period_start, d.period_end]
  )
  if (jobs.rows.length === 0) return NextResponse.json({ error: 'No unpaid completed jobs found in this range.' }, { status: 404 })

  const totalHours = jobs.rows.reduce((s, j) => s + Number(j.operating_hours || 0), 0)
  const payable = d.rate_type === 'hourly' ? Math.round(totalHours * d.rate_amount * 100) / 100 : Math.round(jobs.rows.length * d.rate_amount * 100) / 100

  const payout = await withTransaction(async (client) => {
    const res = await client.query(
      `INSERT INTO operator_payouts (payout_code, operator_id, period_start, period_end, total_jobs, total_hours, payable_amount, paid_amount, balance_amount, status, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,0,$7,'pending',$8) RETURNING *`,
      [generateCode('OPAY'), d.operator_id, d.period_start, d.period_end, jobs.rows.length, totalHours, payable, user.id]
    )
    for (const j of jobs.rows) {
      const hrs = Number(j.operating_hours || 0)
      const amt = d.rate_type === 'hourly' ? Math.round(hrs * d.rate_amount * 100) / 100 : d.rate_amount
      await client.query(
        `INSERT INTO operator_payout_items (payout_id, job_id, rate_type, rate_applied, hours_worked, amount) VALUES ($1,$2,$3,$4,$5,$6)`,
        [res.rows[0].id, j.id, d.rate_type, d.rate_amount, hrs, amt]
      )
    }
    return res.rows[0]
  })
  return NextResponse.json({ data: payout }, { status: 201 })
}
