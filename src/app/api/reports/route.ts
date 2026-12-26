import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/api/auth'

export async function GET() {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const [invRes, payRes, fuelRes, maintRes, opRes] = await Promise.all([
    supabase.from('invoices').select('total_amount, balance_amount').neq('status', 'void'),
    supabase.from('payments').select('amount').eq('is_reversed', false),
    supabase.from('fuel_entries').select('total_cost').eq('is_archived', false),
    supabase.from('maintenance_records').select('total_cost'),
    supabase.from('operator_payouts').select('paid_amount'),
  ])

  const grossRevenue = (invRes.data || []).reduce((s, i) => s + Number(i.total_amount || 0), 0)
  const collectedCash = (payRes.data || []).reduce((s, p) => s + Number(p.amount || 0), 0)
  const outstandingDues = (invRes.data || []).reduce((s, i) => s + Number(i.balance_amount || 0), 0)
  const fuelExpense = (fuelRes.data || []).reduce((s, f) => s + Number(f.total_cost || 0), 0)
  const maintenanceExpense = (maintRes.data || []).reduce((s, m) => s + Number(m.total_cost || 0), 0)
  const operatorPayoutsPaid = (opRes.data || []).reduce((s, o) => s + Number(o.paid_amount || 0), 0)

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
