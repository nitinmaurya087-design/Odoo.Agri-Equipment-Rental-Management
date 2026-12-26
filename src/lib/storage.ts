import { S3Client, GetObjectCommand, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

export const STORAGE_BUCKETS = [
  'equipment-images',
  'job-photos',
  'subsidy-documents',
  'maintenance-docs',
  'farmer-documents',
  'operator-documents',
  'invoice-files',
] as const

export type StorageArea = (typeof STORAGE_BUCKETS)[number]

export function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET_NAME &&
      !process.env.R2_ACCOUNT_ID.includes('your-cloudflare')
  )
}

function getR2Client(): S3Client {
  return new S3Client({
    region: 'auto',
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
    },
  })
}

export function sanitizeStorageKey(area: StorageArea, path: string): string {
  const clean = path
    .replace(/\\/g, '/')
    .replace(/\.\./g, '')
    .replace(/\/+/g, '/')
    .replace(/^\/+|\/+$/g, '')
  return `${area}/${clean}`
}

export async function createSignedDownloadUrl(area: StorageArea, path: string, expiresIn = 300) {
  const client = getR2Client()
  const command = new GetObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME,
    Key: sanitizeStorageKey(area, path),
  })
  return getSignedUrl(client, command, { expiresIn })
}

export async function createSignedUploadUrl(
  area: StorageArea,
  path: string,
  contentType: string,
  expiresIn = 300
) {
  const client = getR2Client()
  const command = new PutObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME,
    Key: sanitizeStorageKey(area, path),
    ContentType: contentType,
  })
  return getSignedUrl(client, command, { expiresIn })
}

export async function deleteStorageObject(area: StorageArea, path: string) {
  const client = getR2Client()
  const command = new DeleteObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME,
    Key: sanitizeStorageKey(area, path),
  })
  return client.send(command)
}
