import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { isDatabaseConfigured, query } from '@/lib/db'
import { isAuthConfigured } from '@/lib/auth'
import { isR2Configured } from '@/lib/storage'

export async function GET() {
  // Force dynamic execution per request under Next.js 16 Cache Components
  await headers()

  const dbConfigured = isDatabaseConfigured()
  const authConfigured = isAuthConfigured()
  const storageConfigured = isR2Configured()
  let dbConnected = false
  let schemaReady = false
  let missingAuthTables: string[] = []

  if (dbConfigured) {
    try {
      await query('SELECT 1 AS ok')
      dbConnected = true

      const regCheck = await query<{ table_name: string; reg: string | null }>(`
        SELECT t AS table_name, to_regclass('public.' || quote_ident(t))::text AS reg
        FROM unnest(ARRAY['user', 'session', 'account', 'verification']) AS t
      `)
      missingAuthTables = regCheck.rows.filter((r) => !r.reg).map((r) => r.table_name)
      schemaReady = missingAuthTables.length === 0
    } catch {
      dbConnected = false
      schemaReady = false
    }
  }

  const ready = dbConfigured && dbConnected && schemaReady && authConfigured
  const overallStatus = ready
    ? 'healthy'
    : !dbConfigured || !authConfigured
      ? 'awaiting_external_config'
      : 'degraded'

  return NextResponse.json(
    {
      status: overallStatus,
      liveness: 'ok',
      ready,
      checkedAt: new Date().toISOString(),
      database: {
        provider: 'neon-postgresql',
        configured: dbConfigured,
        connected: dbConnected,
        schemaReady,
        ...(dbConnected && !schemaReady ? { missingAuthTables } : {}),
      },
      auth: {
        provider: 'better-auth',
        configured: authConfigured,
      },
      storage: {
        provider: 'cloudflare-r2',
        configured: storageConfigured,
        status: storageConfigured ? 'configured' : 'not_configured',
      },
      onlinePayments: {
        configured: false,
        mode: 'manual_recording_only',
      },
    },
    {
      status: ready ? 200 : 503,
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  )
}
