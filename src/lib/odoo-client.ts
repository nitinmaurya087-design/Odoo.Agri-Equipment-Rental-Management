export interface OdooConfig {
  url: string
  db: string
  username: string
  apiKey: string
}

export interface OdooConfigValidation {
  valid: boolean
  config?: OdooConfig
  missing: string[]
  errors: string[]
}

export function validateOdooConfig(
  env: Record<string, string | undefined> = process.env
): OdooConfigValidation {
  const missing: string[] = []
  const errors: string[] = []

  const url = (env.ODOO_URL || '').trim().replace(/\/+$/, '')
  const db = (env.ODOO_DB || '').trim()
  const username = (env.ODOO_USERNAME || '').trim()
  const apiKey = (env.ODOO_API_KEY || '').trim()

  if (!url) missing.push('ODOO_URL')
  if (!db) missing.push('ODOO_DB')
  if (!username) missing.push('ODOO_USERNAME')
  if (!apiKey) missing.push('ODOO_API_KEY')

  if (url) {
    try {
      const parsed = new URL(url)
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        errors.push('ODOO_URL must start with https:// or http://')
      }
    } catch {
      errors.push('ODOO_URL must be a valid URL.')
    }
  }

  if (missing.length > 0 || errors.length > 0) {
    return { valid: false, missing, errors }
  }

  return { valid: true, missing: [], errors: [], config: { url, db, username, apiKey } }
}

export function isOdooConfigured(env: Record<string, string | undefined> = process.env): boolean {
  return validateOdooConfig(env).valid
}

/**
 * Pure field-mapping helpers between KrishiFleet OS and Odoo ERP models.
 */
export function mapFarmerToOdooPartner(farmer: {
  farmer_code: string
  full_name: string
  mobile: string
  district?: string | null
  address?: string | null
}) {
  return {
    name: farmer.full_name,
    ref: farmer.farmer_code,
    phone: farmer.mobile,
    street: farmer.address || undefined,
    city: farmer.district || undefined,
    customer_rank: 1,
    comment: 'Synced from KrishiFleet OS (Source of Truth: KrishiFleet OS)',
  }
}

export function mapEquipmentToOdooVehicle(equipment: {
  equipment_code: string
  name: string
  serial_number?: string | null
  registration_number?: string | null
  current_engine_hours?: number | null
}) {
  return {
    license_plate: equipment.registration_number || equipment.equipment_code,
    vin_sn: equipment.serial_number || undefined,
    odometer: Number(equipment.current_engine_hours || 0),
    description: `${equipment.name} (${equipment.equipment_code})`,
  }
}

export function mapInvoiceToOdooMove(invoice: {
  invoice_number: string
  invoice_date: string
  due_date?: string | null
  total_amount: number
  notes?: string | null
}) {
  return {
    move_type: 'out_invoice',
    ref: invoice.invoice_number,
    invoice_date: invoice.invoice_date,
    invoice_date_due: invoice.due_date || invoice.invoice_date,
    narration: invoice.notes || 'GST-free agricultural machinery hire (KrishiFleet OS)',
    amount_total_hint: Number(invoice.total_amount || 0),
  }
}

/**
 * Safe JSON-RPC call to an Odoo server. Never logs API keys or passwords.
 */
export async function odooJsonRpc<T = unknown>(
  config: OdooConfig,
  service: 'common' | 'object',
  method: string,
  args: unknown[]
): Promise<T> {
  const res = await fetch(`${config.url}/jsonrpc`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      method: 'call',
      params: { service, method, args },
      id: Date.now(),
    }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!res.ok) {
    throw new Error(`Odoo RPC HTTP ${res.status}`)
  }
  const payload = (await res.json()) as { result?: T; error?: { message?: string } }
  if (payload.error) {
    throw new Error(payload.error.message || 'Odoo RPC error')
  }
  return payload.result as T
}
