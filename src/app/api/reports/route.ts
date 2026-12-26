import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/api/auth'
import { query } from '@/lib/db'

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse
  const [inv, pay, fuel, maint, op] = await Promise.all([
    query<{ total_amount: string; balance_amount: string }>("SELECT total_amount, balance_amount FROM invoices WHERE status <> 'void'"),
    query<{ amount: string }>('SELECT amount FROM payments WHERE is_reversed = FALSE'),
    query<{ total_cost: string }>('SELECT total_cost FROM fuel_entries WHERE is_archived = FALSE'),
    query<{ total_cost: string }>('SELECT total_cost FROM maintenance_records'),
    query<{ paid_amount: string }>('SELECT paid_amount FROM operator_payouts'),
  ])
  const grossRevenue = inv.rows.reduce((s, i) => s + Number(i.total_amount || 0), 0)
  const collectedCash = pay.rows.reduce((s, p) => s + Number(p.amount || 0), 0)
  const outstandingDues = inv.rows.reduce((s, i) => s + Number(i.balance_amount || 0), 0)
  const fuelExpense = fuel.rows.reduce((s, f) => s + Number(f.total_cost || 0), 0)
  const maintenanceExpense = maint.rows.reduce((s, m) => s + Number(m.total_cost || 0), 0)
  const operatorPayoutsPaid = op.rows.reduce((s, o) => s + Number(o.paid_amount || 0), 0)
  return NextResponse.json({
    grossRevenue,
    collectedCash,
    outstandingDues,
    fuelExpense,
    maintenanceExpense,
    operatorPayoutsPaid,
    netOperatingContribution: grossRevenue - fuelExpense - maintenanceExpense - operatorPayoutsPaid,
  })
}
