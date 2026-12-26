import crypto from 'crypto'
import { afterEach, describe, expect, it } from 'vitest'
import { isEmailConfigured, sendTransactionalEmail } from '../email'
import {
  isRazorpayConfigured,
  isRazorpayWebhookConfigured,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from '../razorpay'
import { sanitizeStorageKey } from '../storage'

const ORIGINAL_ENV = { ...process.env }

afterEach(() => {
  process.env = { ...ORIGINAL_ENV }
})

describe('External integration safety guards', () => {
  it('sanitizeStorageKey strips leading slashes and path traversal', () => {
    expect(sanitizeStorageKey('equipment-images', '/../../secret/tractor.jpg')).toBe(
      'equipment-images/secret/tractor.jpg'
    )
    expect(sanitizeStorageKey('invoice-files', 'inv-101.pdf')).toBe('invoice-files/inv-101.pdf')
  })

  it('email helper never reports sent=true when SMTP is unconfigured', async () => {
    delete process.env.SMTP_HOST
    delete process.env.SMTP_PORT
    delete process.env.SMTP_USER
    delete process.env.SMTP_PASSWORD
    delete process.env.SMTP_FROM

    expect(isEmailConfigured()).toBe(false)
    const res = await sendTransactionalEmail({
      to: 'test@example.com',
      subject: 'Test',
      html: '<p>Hello</p>',
    })
    expect(res.sent).toBe(false)
    expect(res.provider).toBe('unconfigured')
  })

  it('razorpay helpers detect missing credentials honestly', () => {
    delete process.env.RAZORPAY_KEY_ID
    delete process.env.RAZORPAY_KEY_SECRET
    delete process.env.RAZORPAY_WEBHOOK_SECRET

    expect(isRazorpayConfigured()).toBe(false)
    expect(isRazorpayWebhookConfigured()).toBe(false)
  })

  it('verifyRazorpayPaymentSignature validates authentic and rejects tampered signatures', () => {
    process.env.RAZORPAY_KEY_SECRET = 'unit_test_secret_value'
    const orderId = 'order_test_123'
    const paymentId = 'pay_test_456'
    const validSig = crypto
      .createHmac('sha256', 'unit_test_secret_value')
      .update(`${orderId}|${paymentId}`)
      .digest('hex')

    expect(verifyRazorpayPaymentSignature({ orderId, paymentId, signature: validSig })).toBe(true)
    expect(verifyRazorpayPaymentSignature({ orderId, paymentId, signature: '0'.repeat(64) })).toBe(
      false
    )
    expect(verifyRazorpayPaymentSignature({ orderId, paymentId, signature: 'short' })).toBe(false)
  })

  it('verifyRazorpayWebhookSignature validates authentic and rejects tampered webhook payloads', () => {
    process.env.RAZORPAY_WEBHOOK_SECRET = 'unit_webhook_secret_value'
    const body = JSON.stringify({ event: 'payment.captured', payload: { id: 'pay_1' } })
    const validSig = crypto
      .createHmac('sha256', 'unit_webhook_secret_value')
      .update(body)
      .digest('hex')

    expect(verifyRazorpayWebhookSignature(body, validSig)).toBe(true)
    expect(verifyRazorpayWebhookSignature(body + ' ', validSig)).toBe(false)
    expect(verifyRazorpayWebhookSignature(body, '')).toBe(false)
  })
})
