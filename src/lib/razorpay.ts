import crypto from 'crypto'

export function isRazorpayConfigured(): boolean {
  return Boolean(
    process.env.RAZORPAY_KEY_ID &&
      process.env.RAZORPAY_KEY_SECRET &&
      !process.env.RAZORPAY_KEY_ID.includes('rzp_test_placeholder')
  )
}

export function getRazorpayMode(
  env: Record<string, string | undefined> = process.env
): 'LIVE' | 'TEST MODE' | 'NOT CONFIGURED' | 'CONFIGURATION REQUIRED' {
  const keyId = (env.RAZORPAY_KEY_ID || '').trim()
  const secret = (env.RAZORPAY_KEY_SECRET || '').trim()
  if (!keyId || !secret || keyId.includes('rzp_test_placeholder')) {
    return 'NOT CONFIGURED'
  }
  if (keyId.startsWith('rzp_live_')) return 'LIVE'
  if (keyId.startsWith('rzp_test_')) return 'TEST MODE'
  return 'CONFIGURATION REQUIRED'
}

export function isRazorpayWebhookConfigured(): boolean {
  return Boolean(
    isRazorpayConfigured() &&
      process.env.RAZORPAY_WEBHOOK_SECRET
  )
}

export function verifyRazorpayPaymentSignature(params: {
  orderId: string
  paymentId: string
  signature: string
}): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET
  if (!secret) return false
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest('hex')
  const a = Buffer.from(expected, 'utf8')
  const b = Buffer.from(params.signature, 'utf8')
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(a, b)
}

export function verifyRazorpayWebhookSignature(rawBody: string, signatureHeader: string): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET
  if (!secret || !signatureHeader) return false
  const expected = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex')
  const a = Buffer.from(expected, 'utf8')
  const b = Buffer.from(signatureHeader, 'utf8')
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(a, b)
}

export async function createRazorpayOrder(params: {
  amountInPaise: number
  receipt: string
  notes?: Record<string, string>
}): Promise<{ id: string; amount: number; currency: string; status: string }> {
  const keyId = process.env.RAZORPAY_KEY_ID || ''
  const keySecret = process.env.RAZORPAY_KEY_SECRET || ''
  const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64')

  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authHeader}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: Math.round(params.amountInPaise),
      currency: 'INR',
      receipt: params.receipt.slice(0, 40),
      notes: params.notes || {},
    }),
  })

  if (!res.ok) {
    throw new Error(`Razorpay order creation failed with status ${res.status}`)
  }

  return (await res.json()) as { id: string; amount: number; currency: string; status: string }
}
