import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/api/auth'
import { readJsonBody } from '@/lib/api/parse-json'
import { isValidEmailAddress, sendTransactionalEmail, validateSmtpConfig } from '@/lib/email'

const testEmailSchema = z.object({
  to: z.string().min(5).max(160),
})

export async function POST(request: Request) {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse || !user) return errorResponse!

  const role = String((user as { role?: string }).role || '').toLowerCase()
  if (!['admin', 'super_admin', 'manager', 'staff'].includes(role)) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 })
  }

  const smtpCheck = validateSmtpConfig()
  if (!smtpCheck.valid) {
    return NextResponse.json(
      {
        sent: false,
        status: 'NOT CONFIGURED',
        missingEnv: smtpCheck.missing,
        error: `SMTP is not configured (missing: ${smtpCheck.missing.join(', ')}).`,
      },
      { status: 503 }
    )
  }

  const body = await readJsonBody(request)
  if (!body.ok) return body.errorResponse
  const parsed = testEmailSchema.safeParse(body.data)
  if (!parsed.success || !isValidEmailAddress(parsed.data.to)) {
    return NextResponse.json({ error: 'Provide a valid recipient email address.' }, { status: 400 })
  }

  const result = await sendTransactionalEmail({
    to: parsed.data.to,
    subject: 'KrishiFleet OS — SMTP Test Delivery',
    html: `<p>Your KrishiFleet OS SMTP email integration is working correctly.</p><p style="font-size:12px;color:#64748b">Sent at ${new Date().toISOString()}</p>`,
    text: `Your KrishiFleet OS SMTP email integration is working correctly. Sent at ${new Date().toISOString()}`,
  })

  if (!result.sent) {
    return NextResponse.json(
      { sent: false, status: result.rateLimited ? 'RATE LIMITED' : 'CONNECTION FAILED', error: result.reason },
      { status: result.rateLimited ? 429 : 502 }
    )
  }

  return NextResponse.json({
    sent: true,
    status: 'CONNECTED',
    messageId: result.messageId,
  })
}
