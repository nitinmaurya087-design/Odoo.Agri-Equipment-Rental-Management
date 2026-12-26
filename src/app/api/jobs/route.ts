import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { query } from '@/lib/db'
import { generateCode } from '@/lib/utils'

const schema = z.object({
  farmer_id: z.string().uuid(),
  equipment_id: z.string().uuid(),
  operator_id: z.string().uuid().optional().nullable(),
  job_date: z.string().min(1),
  work_type: z.string().min(2).max(120),
  area_covered: z.number().min(0).default(0),
  operating_hours: z.number().min(0).default(0),
  charges: z.number().min(0).default(0),
})

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const { rows } = await query('SELECT * FROM jobs ORDER BY job_date DESC')
  return NextResponse.json({ data: rows })
}

export async function POST(request: Request) {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const parsed = schema.safeParse(await request.json())
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  const d = parsed.data
  const { rows } = await query(
    `INSERT INTO jobs (job_code, farmer_id, equipment_id, operator_id, job_date, work_type, area_covered, operating_hours, charges, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'scheduled') RETURNING *`,
    [generateCode('JOB'), d.farmer_id, d.equipment_id, d.operator_id || null, d.job_date, d.work_type, d.area_covered, d.operating_hours, d.charges]
  )
  return NextResponse.json({ data: rows[0] }, { status: 201 })
}

export async function PATCH(request: Request) {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const parsed = z.object({ id: z.string().uuid(), status: z.enum(['scheduled', 'in_progress', 'completed', 'delayed', 'cancelled']) }).safeParse(await request.json())
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  const { rows } = await query('UPDATE jobs SET status = $2, updated_at = NOW() WHERE id = $1 RETURNING *', [parsed.data.id, parsed.data.status])
  return NextResponse.json({ data: rows[0] })
}
