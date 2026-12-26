import { NextResponse } from 'next/server'
import { isDatabaseConfigured, query } from '@/lib/db'
import { isAuthConfigured } from '@/lib/auth'
import { isR2Configured } from '@/lib/storage'

export async function GET() {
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

  return NextResponse.json({
    status: dbConnected ? 'healthy' : 'awaiting_external_config',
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
  })
}
