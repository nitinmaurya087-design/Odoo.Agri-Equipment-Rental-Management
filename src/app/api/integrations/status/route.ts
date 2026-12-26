import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/api/auth'
import { query } from '@/lib/db'
import { isAuthConfigured } from '@/lib/auth'
import { isR2Configured } from '@/lib/storage'
import { getStorageBudgetConfig } from '@/lib/storage-budget'
import { validateSmtpConfig } from '@/lib/email'
import { getRazorpayMode, isRazorpayConfigured, isRazorpayWebhookConfigured } from '@/lib/razorpay'
import { validateOdooConfig } from '@/lib/odoo-client'

export type ProviderHealthStatus =
  | 'CONNECTED'
  | 'LIVE'
  | 'TEST MODE'
  | 'NOT CONFIGURED'
  | 'CONFIGURATION REQUIRED'
  | 'CONNECTION FAILED'

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  let dbConnected = false
  let dbError: string | null = null
  try {
    await query('SELECT 1 AS ok')
    dbConnected = true
  } catch {
    dbError = 'Could not reach PostgreSQL database.'
  }

  const r2Budget = getStorageBudgetConfig()
  const r2Configured = isR2Configured()
  const smtpCheck = validateSmtpConfig()
  const odooCheck = validateOdooConfig()
  const razorpayMode = getRazorpayMode()
  const whatsappConfigured = Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID)

  const providers = [
    {
      id: 'neon-postgresql',
      name: 'Neon PostgreSQL',
      category: 'Database',
      status: (dbConnected ? 'CONNECTED' : 'CONNECTION FAILED') as ProviderHealthStatus,
      requiredEnv: ['DATABASE_URL', 'DATABASE_URL_UNPOOLED'],
      missingEnv: [
        ...(!process.env.DATABASE_URL ? ['DATABASE_URL'] : []),
        ...(!process.env.DATABASE_URL_UNPOOLED ? ['DATABASE_URL_UNPOOLED (optional)'] : []),
      ],
      details: dbConnected
        ? 'Primary pooled connection verified via SELECT 1.'
        : dbError || 'Connection check failed.',
    },
    {
      id: 'better-auth',
      name: 'Better Auth',
      category: 'Authentication',
      status: (isAuthConfigured() ? 'CONNECTED' : 'CONFIGURATION REQUIRED') as ProviderHealthStatus,
      requiredEnv: ['BETTER_AUTH_SECRET', 'BETTER_AUTH_URL'],
      missingEnv: [
        ...(!process.env.BETTER_AUTH_SECRET ? ['BETTER_AUTH_SECRET'] : []),
        ...(!process.env.BETTER_AUTH_URL ? ['BETTER_AUTH_URL'] : []),
      ],
      details: isAuthConfigured() ? 'Session authentication and RBAC active.' : 'Missing auth secret or database URL.',
    },
    {
      id: 'cloudflare-r2',
      name: 'Cloudflare R2 Storage',
      category: 'File Storage',
      status: (r2Configured ? 'CONNECTED' : 'NOT CONFIGURED') as ProviderHealthStatus,
      requiredEnv: ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET_NAME'],
      missingEnv: [
        ...(!process.env.R2_ACCOUNT_ID ? ['R2_ACCOUNT_ID'] : []),
        ...(!process.env.R2_ACCESS_KEY_ID ? ['R2_ACCESS_KEY_ID'] : []),
        ...(!process.env.R2_SECRET_ACCESS_KEY ? ['R2_SECRET_ACCESS_KEY'] : []),
        ...(!process.env.R2_BUCKET_NAME ? ['R2_BUCKET_NAME'] : []),
      ],
      details: r2Configured
        ? `Private R2 configured. Budget cap: ${Math.round(r2Budget.maxTotalBytes / (1024 * 1024 * 1024))} GB, uploads ${r2Budget.uploadsEnabled ? 'ENABLED' : 'DISABLED'}.`
        : 'Not activated (free-tier budget guard & MIME/size security already wired).',
    },
    {
      id: 'smtp-email',
      name: 'SMTP / Nodemailer Email',
      category: 'Messaging',
      status: (smtpCheck.valid ? 'CONFIGURATION REQUIRED' : 'NOT CONFIGURED') as ProviderHealthStatus,
      requiredEnv: ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASSWORD', 'SMTP_FROM'],
      missingEnv: smtpCheck.missing,
      details: smtpCheck.valid
        ? 'SMTP env vars valid — click Send Test Email below to verify real inbox delivery.'
        : smtpCheck.errors.join(' ') || 'Missing SMTP credentials. Outbound email stays honestly disabled.',
    },
    {
      id: 'razorpay',
      name: 'Razorpay Online Payments',
      category: 'Payments',
      status: razorpayMode,
      requiredEnv: ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET'],
      missingEnv: [
        ...(!isRazorpayConfigured() ? ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET'] : []),
        ...(!isRazorpayWebhookConfigured() ? ['RAZORPAY_WEBHOOK_SECRET'] : []),
      ],
      details:
        razorpayMode === 'NOT CONFIGURED'
          ? 'Manual Cash / UPI / Bank payment recording active. Configure TEST or LIVE keys to enable Razorpay Checkout.'
          : `Razorpay keys detected (${razorpayMode}). Webhook HMAC verification ${isRazorpayWebhookConfigured() ? 'ENABLED' : 'MISSING SECRET'}.`,
    },
    {
      id: 'odoo-erp',
      name: 'Odoo ERP Sync',
      category: 'ERP',
      status: (odooCheck.valid ? 'CONFIGURATION REQUIRED' : 'NOT CONFIGURED') as ProviderHealthStatus,
      requiredEnv: ['ODOO_URL', 'ODOO_DB', 'ODOO_USERNAME', 'ODOO_API_KEY'],
      missingEnv: odooCheck.missing,
      details: odooCheck.valid
        ? 'Odoo credentials detected — run safe connection check via /api/integrations/odoo/sync.'
        : 'JSON-RPC adapter & field mappers (res.partner, fleet.vehicle, account.move) ready; awaiting Odoo credentials.',
    },
    {
      id: 'whatsapp-business',
      name: 'WhatsApp Business API',
      category: 'Messaging',
      status: (whatsappConfigured ? 'CONFIGURATION REQUIRED' : 'NOT CONFIGURED') as ProviderHealthStatus,
      requiredEnv: ['WHATSAPP_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID'],
      missingEnv: [
        ...(!process.env.WHATSAPP_TOKEN ? ['WHATSAPP_TOKEN'] : []),
        ...(!process.env.WHATSAPP_PHONE_NUMBER_ID ? ['WHATSAPP_PHONE_NUMBER_ID'] : []),
      ],
      details: whatsappConfigured
        ? 'WhatsApp Business env vars detected.'
        : 'In-app Hindi/English notifications active; WhatsApp API credentials not yet configured.',
    },
    {
      id: 'gps-maplibre',
      name: 'MapLibre + Browser GPS',
      category: 'Geospatial',
      status: 'CONNECTED' as ProviderHealthStatus,
      requiredEnv: [],
      missingEnv: [],
      details: 'OpenStreetMap tiles and browser geolocation API active (distinguishes live vs last-known vs demo markers).',
    },
  ]

  return NextResponse.json({
    providers,
    checkedAt: new Date().toISOString(),
  })
}
