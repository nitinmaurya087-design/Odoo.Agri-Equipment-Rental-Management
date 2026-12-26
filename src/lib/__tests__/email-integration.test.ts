import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  buildBookingEmailHtml,
  buildPasswordResetEmail,
  buildPaymentReceiptEmail,
  buildVerificationEmail,
  checkEmailRateLimit,
  escapeHtml,
  isEmailConfigured,
  resetEmailRateLimitForTests,
  sanitizeEmailUrl,
  sendTransactionalEmail,
  setEmailTransportFactoryForTests,
  validateSmtpConfig,
} from '../email'

const VALID_SMTP_ENV = {
  SMTP_HOST: 'smtp.example.com',
  SMTP_PORT: '587',
  SMTP_USER: 'mailer@example.com',
  SMTP_PASSWORD: 'super-secret-smtp-password-never-leak',
  SMTP_FROM: 'KrishiFleet OS <no-reply@example.com>',
}

beforeEach(() => {
  resetEmailRateLimitForTests()
  setEmailTransportFactoryForTests(null)
})

afterEach(() => {
  resetEmailRateLimitForTests()
  setEmailTransportFactoryForTests(null)
})

describe('SMTP configuration validation', () => {
  it('detects missing SMTP fields honestly', () => {
    const res = validateSmtpConfig({})
    expect(res.valid).toBe(false)
    expect(res.missing).toEqual([
      'SMTP_HOST',
      'SMTP_PORT',
      'SMTP_USER',
      'SMTP_PASSWORD',
      'SMTP_FROM',
    ])
    expect(isEmailConfigured({})).toBe(false)
  })

  it('rejects invalid port, hostname protocol, and malformed SMTP_FROM', () => {
    const res = validateSmtpConfig({
      SMTP_HOST: 'https://smtp.example.com',
      SMTP_PORT: '99999',
      SMTP_USER: 'user',
      SMTP_PASSWORD: 'pw',
      SMTP_FROM: 'not-an-email',
    })
    expect(res.valid).toBe(false)
    expect(res.errors.length).toBe(3)
  })

  it('accepts valid 587 (STARTTLS) and infers secure=true for port 465', () => {
    const tls = validateSmtpConfig(VALID_SMTP_ENV)
    expect(tls.valid).toBe(true)
    expect(tls.config?.secure).toBe(false)

    const ssl = validateSmtpConfig({ ...VALID_SMTP_ENV, SMTP_PORT: '465' })
    expect(ssl.valid).toBe(true)
    expect(ssl.config?.secure).toBe(true)
  })
})

describe('Email escaping, URL sanitization, and templates', () => {
  it('escapes HTML special characters and rejects non-http URLs', () => {
    expect(escapeHtml(`<script>alert("x")</script> & 'y'`)).toBe(
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;y&#39;'
    )
    expect(sanitizeEmailUrl('javascript:alert(1)')).toBe('#')
    expect(sanitizeEmailUrl('https://krishifleet-os.vercel.app/reset-password?token=abc')).toBe(
      'https://krishifleet-os.vercel.app/reset-password?token=abc'
    )
  })

  it('builds escaped booking, reset, verification, and receipt templates', () => {
    const booking = buildBookingEmailHtml({
      farmerName: '<b>Ramesh</b>',
      bookingCode: 'BKG-1',
      equipmentName: 'Tractor <img src=x>',
      startDate: '2026-12-27',
      totalAmountINR: 5000,
    })
    expect(booking).not.toContain('<b>Ramesh</b>')
    expect(booking).not.toContain('<img src=x>')
    expect(booking).toContain('&lt;b&gt;Ramesh&lt;/b&gt;')

    const reset = buildPasswordResetEmail({
      name: '<script>x</script>',
      resetUrl: 'javascript:alert(1)',
    })
    expect(reset.html).not.toContain('<script>')
    expect(reset.html).not.toContain('javascript:')
    expect(reset.text).toContain('Reset your KrishiFleet OS password')

    const verify = buildVerificationEmail({
      name: 'Nitin',
      verifyUrl: 'https://krishifleet-os.vercel.app/verify?token=t1',
    })
    expect(verify.html).toContain('Verify Email')
    expect(verify.text).toContain('https://krishifleet-os.vercel.app/verify?token=t1')

    const receipt = buildPaymentReceiptEmail({
      farmerName: 'Sita & Ram',
      invoiceNumber: 'INV-100',
      paymentCode: 'PAY-100',
      amountINR: 2500,
      balanceINR: 500,
    })
    expect(receipt.html).toContain('Sita &amp; Ram')
    expect(receipt.text).toContain('PAY-100')
  })
})

describe('Outbound SMTP transport, rate limiting, and safe errors', () => {
  it('delivers via transport when configured and returns messageId', async () => {
    const sendMail = vi.fn().mockResolvedValue({ messageId: '<msg-1@example.com>' })
    setEmailTransportFactoryForTests(() => ({ sendMail }))

    const res = await sendTransactionalEmail(
      {
        to: 'qa@example.com',
        subject: 'Safe test',
        html: '<p>Hello</p>',
        text: 'Hello',
      },
      VALID_SMTP_ENV
    )
    expect(res.sent).toBe(true)
    expect(res.provider).toBe('smtp')
    expect(res.messageId).toBe('<msg-1@example.com>')
    expect(sendMail).toHaveBeenCalledOnce()
  })

  it('rejects invalid recipient and rate-limits repeated sends without leaking secrets', async () => {
    const sendMail = vi.fn().mockResolvedValue({ messageId: '<msg-2@example.com>' })
    setEmailTransportFactoryForTests(() => ({ sendMail }))

    const bad = await sendTransactionalEmail(
      { to: 'invalid-email', subject: 'x', html: '<p>x</p>' },
      VALID_SMTP_ENV
    )
    expect(bad.sent).toBe(false)
    expect(sendMail).not.toHaveBeenCalled()

    const env = { ...VALID_SMTP_ENV, SMTP_MAX_PER_RECIPIENT_15M: '1' }
    const first = await sendTransactionalEmail(
      { to: 'limit@example.com', subject: '1', html: '<p>1</p>' },
      env
    )
    expect(first.sent).toBe(true)

    const second = await sendTransactionalEmail(
      { to: 'limit@example.com', subject: '2', html: '<p>2</p>' },
      env
    )
    expect(second.sent).toBe(false)
    expect(second.rateLimited).toBe(true)
    expect(checkEmailRateLimit('limit@example.com', env).allowed).toBe(false)
  })

  it('sanitizes SMTP delivery errors so credentials are never leaked', async () => {
    const err = Object.assign(
      new Error(`535 Auth failed for ${VALID_SMTP_ENV.SMTP_PASSWORD}`),
      { code: 'EAUTH' }
    )
    setEmailTransportFactoryForTests(() => ({
      sendMail: vi.fn().mockRejectedValue(err),
    }))

    const res = await sendTransactionalEmail(
      { to: 'qa@example.com', subject: 'Test', html: '<p>Test</p>' },
      VALID_SMTP_ENV
    )
    expect(res.sent).toBe(false)
    expect(res.reason).toContain('SMTP authentication failed')
    expect(res.reason).not.toContain(VALID_SMTP_ENV.SMTP_PASSWORD)
  })
})
