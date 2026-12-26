import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { query } from '@/lib/db'

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const [n, t] = await Promise.all([
    query('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 100'),
    query('SELECT * FROM notification_templates ORDER BY language DESC'),
  ])
  return NextResponse.json({ notifications: n.rows, templates: t.rows })
}

export async function PATCH(request: Request) {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = z.object({ id: z.string().uuid().optional(), markAllRead: z.boolean().optional() }).safeParse(body.data)
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  if (parsed.data.markAllRead) {
    await query('UPDATE notifications SET is_read = TRUE WHERE is_read = FALSE')
    return NextResponse.json({ success: true })
  }
  if (parsed.data.id) {
    await query('UPDATE notifications SET is_read = TRUE WHERE id = $1', [parsed.data.id])
    return NextResponse.json({ success: true })
  }
  return NextResponse.json({ error: 'Provide id or markAllRead' }, { status: 400 })
}
