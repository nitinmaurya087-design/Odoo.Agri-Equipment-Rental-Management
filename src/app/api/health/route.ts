import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { isDatabaseConfigured, query } from '@/lib/db'
import { isAuthConfigured } from '@/lib/auth'
import { isR2Configured } from '@/lib/storage'

export async function GET() {
  // Force dynamic execution per request under Next.js 16 Cache Components
  await headers()

  const dbConfigured = isDatabaseConfigured()
  let dbConnected = false

  if (dbConfigured) {
    try {
      await query('SELECT 1 AS ok')
      dbConnected = true
    } catch {
      dbConnected = false
    }
  }

  return NextResponse.json(
    {
      status: dbConnected ? 'healthy' : 'awaiting_external_config',
      checkedAt: new Date().toISOString(),
      database: {
        provider: 'neon-postgresql',
        configured: dbConfigured,
        connected: dbConnected,
      },
      auth: {
        provider: 'better-auth',
        configured: isAuthConfigured(),
      },
      storage: {
        provider: 'cloudflare-r2',
        configured: isR2Configured(),
      },
    },
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  )
}
