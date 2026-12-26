import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { query, withTransaction } from '@/lib/db'
import { generateCode } from '@/lib/utils'
import { CRM_STAGES } from '@/lib/erp-rules'

const createLeadSchema = z.object({
  farmer_id: z.string().uuid().optional().nullable(),
  farmer_name: z.string().min(2).max(120),
  phone: z.string().min(8).max(20),
  village: z.string().max(120).optional().nullable(),
  crop: z.string().max(100).optional().nullable(),
  land_area_acres: z.number().min(0).optional().nullable(),
  equipment_needed: z.string().max(200).optional().nullable(),
  expected_date: z.string().optional().nullable(),
  source: z.enum(['manual', 'website', 'phone', 'missed_call', 'whatsapp', 'referral']).default('manual'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  estimated_value: z.number().min(0).default(0),
  assigned_to: z.string().max(120).optional().nullable(),
  next_follow_up_at: z.string().optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
  allow_duplicate: z.boolean().optional(),
})

const patchLeadSchema = z.object({
  id: z.string().uuid(),
  stage: z.enum(CRM_STAGES).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  assigned_to: z.string().max(120).optional().nullable(),
  lost_reason: z.string().max(300).optional().nullable(),
  next_follow_up_at: z.string().optional().nullable(),
  activity_note: z.string().max(500).optional().nullable(),
  activity_type: z.enum(['note', 'call', 'whatsapp', 'follow_up']).optional(),
})

export async function GET(request: Request) {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const { searchParams } = new URL(request.url)
  const stage = searchParams.get('stage')
  try {
    const leadsRes = stage
      ? await query('SELECT * FROM crm_leads WHERE stage = $1 ORDER BY updated_at DESC', [stage])
      : await query('SELECT * FROM crm_leads ORDER BY updated_at DESC')
    const actRes = await query(
      'SELECT * FROM crm_lead_activities ORDER BY created_at DESC LIMIT 200'
    )
    return NextResponse.json({ data: leadsRes.rows, activities: actRes.rows })
  } catch {
    return NextResponse.json({ error: 'CRM tables unavailable. Run migration 006.' }, { status: 503 })
  }
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse || !user) return errorResponse!

  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = createLeadSchema.safeParse(body.data)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed. Check farmer name and phone.' }, { status: 400 })
  }
  const d = parsed.data

  try {
    if (!d.allow_duplicate) {
      const dup = await query<{ id: string; lead_code: string; stage: string }>(
        `SELECT id, lead_code, stage FROM crm_leads WHERE phone = $1 AND stage NOT IN ('won', 'lost') LIMIT 1`,
        [d.phone.trim()]
      )
      if (dup.rows.length > 0) {
        return NextResponse.json(
          {
            error: `Active lead ${dup.rows[0].lead_code} already exists for this phone (${dup.rows[0].stage}).`,
            duplicate: dup.rows[0],
          },
          { status: 409 }
        )
      }
    }

    const created = await withTransaction(async (client) => {
      const leadCode = generateCode('LD')
      const inserted = await client.query(
        `INSERT INTO crm_leads (
          lead_code, farmer_id, farmer_name, phone, village, crop, land_area_acres,
          equipment_needed, expected_date, source, priority, estimated_value,
          assigned_to, next_follow_up_at, notes, created_by
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING *`,
        [
          leadCode,
          d.farmer_id || null,
          d.farmer_name.trim(),
          d.phone.trim(),
          d.village || null,
          d.crop || null,
          d.land_area_acres ?? null,
          d.equipment_needed || null,
          d.expected_date || null,
          d.source,
          d.priority,
          d.estimated_value,
          d.assigned_to || null,
          d.next_follow_up_at || null,
          d.notes || null,
          user.id,
        ]
      )
      const lead = inserted.rows[0]
      await client.query(
        `INSERT INTO crm_lead_activities (lead_id, activity_type, to_stage, summary, created_by)
         VALUES ($1, 'stage_change', 'new', $2, $3)`,
        [lead.id, `Lead created from ${d.source} (${d.equipment_needed || 'General inquiry'})`, user.id]
      )
      return lead
    })

    return NextResponse.json({ data: created }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Could not create lead.' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse || !user) return errorResponse!

  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = patchLeadSchema.safeParse(body.data)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed.' }, { status: 400 })
  }
  const d = parsed.data

  try {
    const updated = await withTransaction(async (client) => {
      const existing = await client.query<{ id: string; stage: string }>(
        'SELECT id, stage FROM crm_leads WHERE id = $1 FOR UPDATE',
        [d.id]
      )
      if (existing.rows.length === 0) return null
      const prevStage = existing.rows[0].stage

      const res = await client.query(
        `UPDATE crm_leads
         SET stage = COALESCE($2, stage),
             priority = COALESCE($3, priority),
             assigned_to = COALESCE($4, assigned_to),
             lost_reason = COALESCE($5, lost_reason),
             next_follow_up_at = COALESCE($6, next_follow_up_at),
             updated_at = NOW()
         WHERE id = $1 RETURNING *`,
        [d.id, d.stage ?? null, d.priority ?? null, d.assigned_to ?? null, d.lost_reason ?? null, d.next_follow_up_at ?? null]
      )

      if (d.stage && d.stage !== prevStage) {
        await client.query(
          `INSERT INTO crm_lead_activities (lead_id, activity_type, from_stage, to_stage, summary, created_by)
           VALUES ($1, 'stage_change', $2, $3, $4, $5)`,
          [
            d.id,
            prevStage,
            d.stage,
            `Stage moved from ${prevStage} to ${d.stage}${d.lost_reason ? ` (${d.lost_reason})` : ''}`,
            user.id,
          ]
        )
      }
      if (d.activity_note && d.activity_note.trim()) {
        await client.query(
          `INSERT INTO crm_lead_activities (lead_id, activity_type, summary, created_by)
           VALUES ($1, $2, $3, $4)`,
          [d.id, d.activity_type || 'note', d.activity_note.trim(), user.id]
        )
      }
      return res.rows[0]
    })

    if (!updated) return NextResponse.json({ error: 'Lead not found.' }, { status: 404 })
    return NextResponse.json({ data: updated })
  } catch {
    return NextResponse.json({ error: 'Could not update lead.' }, { status: 500 })
  }
}
