import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/api/auth'
import { odooJsonRpc, validateOdooConfig } from '@/lib/odoo-client'

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const check = validateOdooConfig()
  if (!check.valid || !check.config) {
    return NextResponse.json(
      {
        status: 'NOT CONFIGURED',
        configured: false,
        missingEnv: check.missing,
        errors: check.errors,
        message: 'Odoo ERP credentials are not configured. Set ODOO_URL, ODOO_DB, ODOO_USERNAME, and ODOO_API_KEY.',
      },
      { status: 503 }
    )
  }

  try {
    const uid = await odooJsonRpc<number | false>(check.config, 'common', 'authenticate', [
      check.config.db,
      check.config.username,
      check.config.apiKey,
      {},
    ])
    if (!uid) {
      return NextResponse.json(
        { status: 'CONNECTION FAILED', configured: true, error: 'Odoo authentication returned false.' },
        { status: 502 }
      )
    }
    return NextResponse.json({
      status: 'CONNECTED',
      configured: true,
      authenticated: true,
      uid,
    })
  } catch {
    return NextResponse.json(
      { status: 'CONNECTION FAILED', configured: true, error: 'Could not reach Odoo JSON-RPC endpoint.' },
      { status: 502 }
    )
  }
}

export async function POST() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const check = validateOdooConfig()
  if (!check.valid || !check.config) {
    return NextResponse.json(
      {
        synced: false,
        status: 'NOT CONFIGURED',
        missingEnv: check.missing,
        error: 'Odoo ERP credentials are missing. No records were synced.',
      },
      { status: 503 }
    )
  }

  try {
    const uid = await odooJsonRpc<number | false>(check.config, 'common', 'authenticate', [
      check.config.db,
      check.config.username,
      check.config.apiKey,
      {},
    ])
    if (!uid) {
      return NextResponse.json({ synced: false, status: 'CONNECTION FAILED', error: 'Odoo authentication failed.' }, { status: 502 })
    }
    const installedModules = await odooJsonRpc<Array<{ name: string; state: string }>>(
      check.config,
      'object',
      'execute_kw',
      [
        check.config.db,
        uid,
        check.config.apiKey,
        'ir.module.module',
        'search_read',
        [[['state', '=', 'installed'], ['name', 'in', ['crm', 'sale', 'fleet', 'maintenance', 'account', 'stock', 'hr']]]],
        { fields: ['name', 'state'] },
      ]
    )
    return NextResponse.json({
      synced: true,
      status: 'CONNECTED',
      installedModules,
      checkedAt: new Date().toISOString(),
    })
  } catch {
    return NextResponse.json(
      { synced: false, status: 'CONNECTION FAILED', error: 'Odoo synchronization check failed.' },
      { status: 502 }
    )
  }
}
