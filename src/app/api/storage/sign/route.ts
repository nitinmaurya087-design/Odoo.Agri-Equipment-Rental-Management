import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { STORAGE_BUCKETS, isR2Configured, createSignedDownloadUrl, createSignedUploadUrl } from '@/lib/storage'

const signSchema = z.object({
  action: z.enum(['download', 'upload']).default('download'),
  bucket: z.enum(STORAGE_BUCKETS),
  path: z.string().min(1).max(300),
  contentType: z.string().optional(),
  expiresIn: z.number().int().min(60).max(3600).default(300),
})

export async function POST(request: Request) {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  if (!isR2Configured()) {
    return NextResponse.json(
      { error: 'Cloudflare R2 storage is not configured yet (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME).' },
      { status: 503 }
    )
  }

  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = signSchema.safeParse(body.data)
  if (!parsed.success || parsed.data.path.includes('..')) {
    return NextResponse.json({ error: 'Invalid bucket or file path' }, { status: 400 })
  }

  const { action, bucket, path, contentType, expiresIn } = parsed.data
  const signedUrl =
    action === 'upload'
      ? await createSignedUploadUrl(bucket, path, contentType || 'application/octet-stream', expiresIn)
      : await createSignedDownloadUrl(bucket, path, expiresIn)

  return NextResponse.json({ signedUrl, expiresIn, provider: 'cloudflare-r2' })
}
