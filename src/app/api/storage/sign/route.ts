import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'

const PRIVATE_BUCKETS = [
  'farmer-documents',
  'operator-documents',
  'job-photos',
  'maintenance-docs',
  'subsidy-documents',
  'invoice-files',
] as const

const signSchema = z.object({
  bucket: z.enum(PRIVATE_BUCKETS),
  path: z.string().min(1).max(300),
  expiresIn: z.number().int().min(60).max(3600).default(300),
})

export async function POST(request: Request) {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const parsed = signSchema.safeParse(await request.json())
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid bucket or file path' }, { status: 400 })
  }

  // Prevent path traversal
  if (parsed.data.path.includes('..')) {
    return NextResponse.json({ error: 'Invalid file path' }, { status: 400 })
  }

  const { data, error } = await supabase.storage
    .from(parsed.data.bucket)
    .createSignedUrl(parsed.data.path, parsed.data.expiresIn)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ signedUrl: data.signedUrl, expiresIn: parsed.data.expiresIn })
}
