import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'

const patchSchema = z.object({
  id: z.string().uuid().optional(),
  markAllRead: z.boolean().optional(),
})

export async function GET() {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const [nRes, tRes] = await Promise.all([
    supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(100),
    supabase.from('notification_templates').select('*').order('language', { ascending: false }),
  ])

  if (nRes.error) return NextResponse.json({ error: nRes.error.message }, { status: 500 })
  return NextResponse.json({ notifications: nRes.data, templates: tRes.data || [] })
}

export async function PATCH(request: Request) {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const parsed = patchSchema.safeParse(await request.json())
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 })

  if (parsed.data.markAllRead) {
    const { error } = await supabase.from('notifications').update({ is_read: true }).eq('is_read', false)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true })
  }

  if (parsed.data.id) {
    const { error } = await supabase.from('notifications').update({ is_read: true }).eq('id', parsed.data.id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true })
  }

  return NextResponse.json({ error: 'Provide id or markAllRead' }, { status: 400 })
}
