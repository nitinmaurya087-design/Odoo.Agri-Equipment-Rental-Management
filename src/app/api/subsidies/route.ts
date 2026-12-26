import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { query } from '@/lib/db'
import { generateCode } from '@/lib/utils'

const schema = z.object({
  machine_name: z.string().min(2).max(120),
  purchase_price: z.number().min(0),
  eligible_amount: z.number().min(0).optional(),
  subsidy_percentage: z.number().min(0).max(100).default(40),
  status: z.enum(['draft','documents_pending','ready_to_submit','submitted','under_review','additional_documents_required','approved','rejected','amount_received']).default('draft'),
})

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const { rows } = await query('SELECT * FROM subsidy_applications ORDER BY created_at DESC')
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
  const { rows } = await query(
    `INSERT INTO subsidy_applications (application_code, machine_name, purchase_price, eligible_amount, subsidy_percentage, status, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [generateCode('SUB'), d.machine_name, d.purchase_price, d.eligible_amount ?? d.purchase_price, d.subsidy_percentage, d.status, user.id]
  )
  return NextResponse.json({ data: rows[0] }, { status: 201 })
}
