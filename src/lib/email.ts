export interface TransactionalEmailInput {
  to: string
  subject: string
  html: string
  text?: string
}

export interface EmailSendResult {
  sent: boolean
  provider: 'smtp' | 'unconfigured'
  reason?: string
}

export function isEmailConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_PORT &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASSWORD &&
      process.env.SMTP_FROM
  )
}

/**
 * Honest transactional email helper.
 * Never reports success unless a real outbound SMTP delivery succeeds.
 * Does not log passwords, reset tokens, or SMTP credentials.
 */
export async function sendTransactionalEmail(
  input: TransactionalEmailInput
): Promise<EmailSendResult> {
  if (!isEmailConfigured()) {
    return {
      sent: false,
      provider: 'unconfigured',
      reason: 'SMTP email delivery is not configured (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM).',
    }
  }

  // Note: install `nodemailer` only when real SMTP credentials are provisioned.
  // Until a live SMTP transport is wired, never pretend an email was delivered.
  void input
  return {
    sent: false,
    provider: 'smtp',
    reason: 'SMTP environment variables detected, but outbound SMTP transport library is not yet attached.',
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function buildBookingEmailHtml(params: {
  farmerName: string
  bookingCode: string
  equipmentName: string
  startDate: string
  totalAmountINR: number
}) {
  return `
    <div style="font-family:system-ui,-apple-system,sans-serif;color:#0f172a;line-height:1.5">
      <h2 style="color:#15803d;margin-bottom:8px">Booking Update — ${escapeHtml(params.bookingCode)}</h2>
      <p>Namaste ${escapeHtml(params.farmerName)},</p>
      <p>Your booking for <strong>${escapeHtml(params.equipmentName)}</strong> on <strong>${escapeHtml(params.startDate)}</strong> is recorded with total amount <strong>₹${params.totalAmountINR.toLocaleString('en-IN')}</strong> (GST-free agricultural service).</p>
      <p style="font-size:12px;color:#64748b;margin-top:24px">KrishiFleet OS — Agricultural Equipment Rental &amp; Fleet Management</p>
    </div>
  `.trim()
}
