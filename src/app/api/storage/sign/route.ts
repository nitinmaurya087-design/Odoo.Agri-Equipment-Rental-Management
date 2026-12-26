import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import {
  STORAGE_BUCKETS,
  isR2Configured,
  createSignedDownloadUrl,
  createSignedUploadUrl,
  deleteStorageObject,
} from '@/lib/storage'
import { checkUploadBudget, recordReservedUpload } from '@/lib/storage-budget'

const ALLOWED_UPLOAD_CONTENT_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'text/plain',
  'text/csv',
])

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024 // 10 MB
const PRIVILEGED_ROLES = new Set(['admin', 'super_admin', 'manager', 'staff', 'dispatcher'])

const signSchema = z.object({
  action: z.enum(['download', 'upload', 'delete']).default('download'),
  bucket: z.enum(STORAGE_BUCKETS),
  path: z.string().min(1).max(300),
  contentType: z.string().optional(),
  sizeBytes: z.number().int().positive().max(MAX_UPLOAD_BYTES).optional(),
  expiresIn: z.number().int().min(60).max(3600).default(300),
})

export async function POST(request: Request) {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse || !user) return errorResponse!

  const userRole = String((user as { role?: string }).role || '').toLowerCase()
  if (!PRIVILEGED_ROLES.has(userRole)) {
    return NextResponse.json(
      { error: 'Forbidden: insufficient permissions for storage access.' },
      { status: 403 }
    )
  }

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
    return NextResponse.json({ error: 'Invalid bucket, file path, or file size (max 10 MB).' }, { status: 400 })
  }

  const { action, bucket, path, contentType, sizeBytes, expiresIn } = parsed.data

  if (action === 'upload') {
    const normalizedType = (contentType || '').toLowerCase().trim()
    if (!ALLOWED_UPLOAD_CONTENT_TYPES.has(normalizedType)) {
      return NextResponse.json(
        { error: 'Unsupported file type. Allowed: JPEG, PNG, WebP, PDF, TXT, CSV.' },
        { status: 400 }
      )
    }

    // Reserve worst-case MAX_UPLOAD_BYTES if caller omits sizeBytes so the budget cap cannot be bypassed
    const reservedBytes = sizeBytes ?? MAX_UPLOAD_BYTES
    const budget = checkUploadBudget(reservedBytes)
    if (!budget.allowed) {
      return NextResponse.json(
        {
          error: budget.reason || 'Upload budget exceeded.',
          budgetExceeded: budget.status === 429,
          remainingBytes: budget.remainingBytes,
          remainingUploads: budget.remainingUploads,
        },
        { status: budget.status }
      )
    }

    const signedUrl = await createSignedUploadUrl(bucket, path, normalizedType, expiresIn)
    recordReservedUpload(reservedBytes)
    return NextResponse.json({
      signedUrl,
      expiresIn,
      provider: 'cloudflare-r2',
      remainingBytes: budget.remainingBytes,
      remainingUploads: budget.remainingUploads,
    })
  }

  if (action === 'delete') {
    await deleteStorageObject(bucket, path)
    return NextResponse.json({ deleted: true, bucket, path, provider: 'cloudflare-r2' })
  }

  const signedUrl = await createSignedDownloadUrl(bucket, path, expiresIn)
  return NextResponse.json({ signedUrl, expiresIn, provider: 'cloudflare-r2' })
}
