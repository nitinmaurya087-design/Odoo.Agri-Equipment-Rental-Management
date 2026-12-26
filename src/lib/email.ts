import nodemailer, { type Transporter } from 'nodemailer'

export interface TransactionalEmailInput {
  to: string
  subject: string
  html: string
  text?: string
}

export interface EmailSendResult {
  sent: boolean
  provider: 'smtp' | 'unconfigured'
  messageId?: string
  rateLimited?: boolean
  reason?: string
}

export interface SmtpConfig {
  host: string
  port: number
  secure: boolean
  user: string
  password: string
  from: string
}

export interface SmtpConfigValidation {
  valid: boolean
  config?: SmtpConfig
  missing: string[]
  errors: string[]
}

export interface EmailRateLimitStatus {
  allowed: boolean
  retryAfterSeconds: number
  reason?: string
}

const RATE_WINDOW_MS = 15 * 60 * 1000
const DEFAULT_MAX_PER_RECIPIENT = 5
const DEFAULT_MAX_GLOBAL = 60
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const DISPLAY_EMAIL_REGEX = /^[^<>]+<[^\s@]+@[^\s@]+\.[^\s@]+>$/

const recipientTimestamps = new Map<string, number[]>()
let globalTimestamps: number[] = []

let customTransportFactory: ((config: SmtpConfig) => Pick<Transporter, 'sendMail'>) | null = null

export function setEmailTransportFactoryForTests(
  factory: ((config: SmtpConfig) => Pick<Transporter, 'sendMail'>) | null
): void {
  customTransportFactory = factory
}

export function resetEmailRateLimitForTests(): void {
  recipientTimestamps.clear()
  globalTimestamps = []
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw || raw.trim() === '') return fallback
  const n = Number(raw)
  if (!Number.isFinite(n) || n <= 0) return fallback
  return Math.floor(n)
}

export function isValidEmailAddress(value: string): boolean {
  const trimmed = value.trim()
  return EMAIL_REGEX.test(trimmed)
}

function isValidFromAddress(value: string): boolean {
  const trimmed = value.trim()
  return EMAIL_REGEX.test(trimmed) || DISPLAY_EMAIL_REGEX.test(trimmed)
}

export function validateSmtpConfig(
  env: Record<string, string | undefined> = process.env
): SmtpConfigValidation {
  const missing: string[] = []
  const errors: string[] = []

  const host = (env.SMTP_HOST || '').trim()
  const portRaw = (env.SMTP_PORT || '').trim()
  const user = (env.SMTP_USER || '').trim()
  const password = env.SMTP_PASSWORD || ''
  const from = (env.SMTP_FROM || '').trim()

  if (!host) missing.push('SMTP_HOST')
  if (!portRaw) missing.push('SMTP_PORT')
  if (!user) missing.push('SMTP_USER')
  if (!password) missing.push('SMTP_PASSWORD')
  if (!from) missing.push('SMTP_FROM')

  let port = 0
  if (portRaw) {
    port = Number(portRaw)
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      errors.push('SMTP_PORT must be an integer between 1 and 65535.')
    }
  }

  if (from && !isValidFromAddress(from)) {
    errors.push('SMTP_FROM must be a valid email address or "Name <email@domain>".')
  }

  if (host && (/\s/.test(host) || host.includes('://'))) {
    errors.push('SMTP_HOST must be a bare hostname without protocol or whitespace.')
  }

  if (missing.length > 0 || errors.length > 0) {
    return { valid: false, missing, errors }
  }

  const secureRaw = (env.SMTP_SECURE || '').trim().toLowerCase()
  const secure = secureRaw === 'true' || secureRaw === '1' ? true : secureRaw === 'false' || secureRaw === '0' ? false : port === 465

  return {
    valid: true,
    missing: [],
    errors: [],
    config: { host, port, secure, user, password, from },
  }
}

export function isEmailConfigured(env: Record<string, string | undefined> = process.env): boolean {
  return validateSmtpConfig(env).valid
}

export function checkEmailRateLimit(
  recipient: string,
  env: Record<string, string | undefined> = process.env,
  nowMs = Date.now()
): EmailRateLimitStatus {
  const maxPerRecipient = parsePositiveInt(env.SMTP_MAX_PER_RECIPIENT_15M, DEFAULT_MAX_PER_RECIPIENT)
  const maxGlobal = parsePositiveInt(env.SMTP_MAX_GLOBAL_15M, DEFAULT_MAX_GLOBAL)
  const cutoff = nowMs - RATE_WINDOW_MS

  globalTimestamps = globalTimestamps.filter((ts) => ts > cutoff)
  if (globalTimestamps.length >= maxGlobal) {
    const oldest = globalTimestamps[0]
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + RATE_WINDOW_MS - nowMs) / 1000))
    return {
      allowed: false,
      retryAfterSeconds,
      reason: 'Global outbound email rate limit reached. Please try again later.',
    }
  }

  const key = recipient.trim().toLowerCase()
  const list = (recipientTimestamps.get(key) || []).filter((ts) => ts > cutoff)
  recipientTimestamps.set(key, list)
  if (list.length >= maxPerRecipient) {
    const oldest = list[0]
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + RATE_WINDOW_MS - nowMs) / 1000))
    return {
      allowed: false,
      retryAfterSeconds,
      reason: 'Too many emails sent to this address recently. Please try again later.',
    }
  }

  return { allowed: true, retryAfterSeconds: 0 }
}

function recordEmailTimestamp(recipient: string, nowMs = Date.now()): void {
  const key = recipient.trim().toLowerCase()
  const list = recipientTimestamps.get(key) || []
  list.push(nowMs)
  recipientTimestamps.set(key, list)
  globalTimestamps.push(nowMs)
}

function sanitizeDeliveryError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : ''
  if (code === 'EAUTH') return 'SMTP authentication failed. Verify SMTP_USER and SMTP_PASSWORD.'
  if (code === 'ECONNECTION' || code === 'ECONNREFUSED') {
    return 'Could not connect to SMTP server. Verify SMTP_HOST and SMTP_PORT.'
  }
  if (code === 'ETIMEDOUT' || code === 'ESOCKET') {
    return 'SMTP server timed out while sending the message.'
  }
  return 'Outbound email delivery failed due to an SMTP transport error.'
}

/**
 * Honest transactional email helper backed by Nodemailer SMTP.
 * Never reports success unless a real outbound SMTP delivery succeeds.
 * Never logs passwords, reset tokens, verification URLs, or SMTP credentials.
 */
export async function sendTransactionalEmail(
  input: TransactionalEmailInput,
  env: Record<string, string | undefined> = process.env
): Promise<EmailSendResult> {
  const validation = validateSmtpConfig(env)
  if (!validation.valid || !validation.config) {
    const details =
      validation.missing.length > 0
        ? `missing: ${validation.missing.join(', ')}`
        : validation.errors.join(' ')
    return {
      sent: false,
      provider: 'unconfigured',
      reason: `SMTP email delivery is not configured (${details}).`,
    }
  }

  if (!isValidEmailAddress(input.to)) {
    return {
      sent: false,
      provider: 'smtp',
      reason: 'Invalid recipient email address.',
    }
  }

  const rate = checkEmailRateLimit(input.to, env)
  if (!rate.allowed) {
    return {
      sent: false,
      provider: 'smtp',
      rateLimited: true,
      reason: rate.reason,
    }
  }

  const cfg = validation.config
  const transport = customTransportFactory
    ? customTransportFactory(cfg)
    : nodemailer.createTransport({
        host: cfg.host,
        port: cfg.port,
        secure: cfg.secure,
        auth: {
          user: cfg.user,
          pass: cfg.password,
        },
        connectionTimeout: 8_000,
        greetingTimeout: 8_000,
        socketTimeout: 10_000,
      })

  try {
    const info = await transport.sendMail({
      from: cfg.from,
      to: input.to.trim(),
      subject: input.subject.slice(0, 200),
      html: input.html,
      text: input.text,
    })
    recordEmailTimestamp(input.to)
    return {
      sent: true,
      provider: 'smtp',
      messageId: typeof info?.messageId === 'string' ? info.messageId : undefined,
    }
  } catch (err) {
    return {
      sent: false,
      provider: 'smtp',
      reason: sanitizeDeliveryError(err),
    }
  }
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function sanitizeEmailUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '#'
    }
    return parsed.toString()
  } catch {
    return '#'
  }
}

function wrapEmailLayout(title: string, bodyHtml: string): string {
  return `
    <div style="font-family:system-ui,-apple-system,sans-serif;color:#0f172a;line-height:1.5;max-width:560px;margin:0 auto">
      <h2 style="color:#15803d;margin-bottom:12px">${escapeHtml(title)}</h2>
      ${bodyHtml}
      <p style="font-size:12px;color:#64748b;margin-top:24px;border-top:1px solid #e2e8f0;padding-top:12px">
        KrishiFleet OS — Agricultural Equipment Rental &amp; Fleet Management
      </p>
    </div>
  `.trim()
}

export function buildBookingEmailHtml(params: {
  farmerName: string
  bookingCode: string
  equipmentName: string
  startDate: string
  totalAmountINR: number
}) {
  return wrapEmailLayout(
    `Booking Update — ${params.bookingCode}`,
    `<p>Namaste ${escapeHtml(params.farmerName)},</p>
     <p>Your booking for <strong>${escapeHtml(params.equipmentName)}</strong> on <strong>${escapeHtml(params.startDate)}</strong> is recorded with total amount <strong>₹${params.totalAmountINR.toLocaleString('en-IN')}</strong> (GST-free agricultural service).</p>`
  )
}

export function buildPasswordResetEmail(params: { name?: string | null; resetUrl: string }) {
  const safeName = escapeHtml(params.name?.trim() || 'User')
  const safeUrl = sanitizeEmailUrl(params.resetUrl)
  const href = escapeHtml(safeUrl)
  const subject = 'Reset your KrishiFleet OS password'
  const html = wrapEmailLayout(
    'Password Reset Request',
    `<p>Namaste ${safeName},</p>
     <p>We received a request to reset your KrishiFleet OS password. Use the button below to choose a new password:</p>
     <p style="margin:20px 0"><a href="${href}" style="background:#15803d;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600">Reset Password</a></p>
     <p style="font-size:12px;color:#475569">If you did not request this, you can safely ignore this email.</p>`
  )
  const text = `Namaste ${params.name?.trim() || 'User'},\n\nReset your KrishiFleet OS password using this link:\n${safeUrl}\n\nIf you did not request this, ignore this email.`
  return { subject, html, text }
}

export function buildVerificationEmail(params: { name?: string | null; verifyUrl: string }) {
  const safeName = escapeHtml(params.name?.trim() || 'User')
  const safeUrl = sanitizeEmailUrl(params.verifyUrl)
  const href = escapeHtml(safeUrl)
  const subject = 'Verify your KrishiFleet OS email address'
  const html = wrapEmailLayout(
    'Verify Your Email',
    `<p>Namaste ${safeName},</p>
     <p>Please verify your email address to complete your KrishiFleet OS account setup:</p>
     <p style="margin:20px 0"><a href="${href}" style="background:#15803d;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600">Verify Email</a></p>
     <p style="font-size:12px;color:#475569">If you did not create this account, you can safely ignore this email.</p>`
  )
  const text = `Namaste ${params.name?.trim() || 'User'},\n\nVerify your KrishiFleet OS email using this link:\n${safeUrl}\n\nIf you did not create this account, ignore this email.`
  return { subject, html, text }
}

export function buildPaymentReceiptEmail(params: {
  farmerName: string
  invoiceNumber: string
  paymentCode: string
  amountINR: number
  balanceINR: number
}) {
  const subject = `Payment Receipt — ${params.paymentCode} (${params.invoiceNumber})`
  const html = wrapEmailLayout(
    `Payment Receipt — ${params.paymentCode}`,
    `<p>Namaste ${escapeHtml(params.farmerName)},</p>
     <p>We received your payment of <strong>₹${params.amountINR.toLocaleString('en-IN')}</strong> for invoice <strong>${escapeHtml(params.invoiceNumber)}</strong>.</p>
     <p>Remaining balance due: <strong>₹${params.balanceINR.toLocaleString('en-IN')}</strong> (GST-free agricultural service).</p>`
  )
  const text = `Namaste ${params.farmerName},\n\nPayment ${params.paymentCode} of INR ${params.amountINR} received for invoice ${params.invoiceNumber}. Remaining balance: INR ${params.balanceINR}.`
  return { subject, html, text }
}
