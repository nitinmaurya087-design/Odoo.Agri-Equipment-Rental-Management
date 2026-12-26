import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/api/auth'

export async function GET(request: Request) {
  const { supabase, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const season = new URL(request.url).searchParams.get('season') || 'all'
  const today = new Date().toISOString().slice(0, 10)

  const [
    eqRes,
    opRes,
    bRes,
    jRes,
    fuelRes,
    mRes,
    brRes,
    invRes,
    payRes,
    inqRes,
    subRes,
    payoutRes,
  ] = await Promise.all([
    supabase.from('equipment').select('id, name, category, status').eq('is_archived', false),
    supabase.from('operators').select('id, full_name, status').eq('is_archived', false),
    supabase.from('bookings').select('id, equipment_id, status, total_amount, start_datetime, farmer:farmers(full_name)'),
    supabase.from('jobs').select('id, equipment_id, operator_id, job_date, status, operating_hours, area_covered'),
    supabase.from('fuel_entries').select('equipment_id, total_cost, quantity_litres').eq('is_archived', false),
    supabase.from('maintenance_records').select('equipment_id, total_cost, next_service_date, status'),
    supabase.from('breakdown_reports').select('id, equipment_id, severity, repair_status, repair_cost'),
    supabase.from('invoices').select('id, farmer_id, total_amount, paid_amount, balance_amount, status, farmer:farmers(full_name)').neq('status', 'void'),
    supabase.from('payments').select('amount, payment_method, is_reversed').eq('is_reversed', false),
    supabase.from('public_inquiries').select('id, status'),
    supabase.from('subsidy_applications').select('id, machine_name, eligible_amount, subsidy_percentage, estimated_subsidy_amount, approved_amount, received_amount, status'),
    supabase.from('operator_payouts').select('operator_id, payable_amount, paid_amount, balance_amount'),
  ])

  const equipment = eqRes.data || []
  const operators = opRes.data || []
  const bookings = bRes.data || []
  const jobs = jRes.data || []
  const fuel = fuelRes.data || []
  const maintenance = mRes.data || []
  const breakdowns = brRes.data || []
  const invoices = invRes.data || []
  const payments = payRes.data || []
  const inquiries = inqRes.data || []
  const subsidies = subRes.data || []
  const payouts = payoutRes.data || []

  // Section 1: Today's Operations
  const operations = {
    jobsToday: jobs.filter((j) => j.job_date === today).length,
    pendingAllocations: bookings.filter((b) => b.status === 'pending').length,
    confirmedBookings: bookings.filter((b) => b.status === 'approved').length,
    availableMachines: equipment.filter((e) => e.status === 'available').length,
    machinesInUse: equipment.filter((e) => e.status === 'rented').length,
    machinesUnderRepair: equipment.filter((e) => ['maintenance', 'breakdown'].includes(e.status)).length,
    availableOperators: operators.filter((o) => o.status === 'available').length,
    delayedJobs: jobs.filter((j) => j.status === 'delayed').length,
    urgentBreakdowns: breakdowns.filter((b) => b.repair_status !== 'resolved' && ['high', 'critical'].includes(b.severity)).length,
  }

  // Section 2: Booking Funnel
  const funnel = {
    newEnquiries: inquiries.filter((i) => i.status === 'new').length,
    totalEnquiries: inquiries.length,
    confirmed: bookings.filter((b) => b.status === 'approved').length,
    pending: bookings.filter((b) => b.status === 'pending').length,
    ongoing: bookings.filter((b) => b.status === 'ongoing').length,
    completed: bookings.filter((b) => b.status === 'completed').length,
    cancelled: bookings.filter((b) => ['cancelled', 'rejected'].includes(b.status)).length,
  }

  // Section 3: Machine Profitability
  const machineProfitability = equipment.map((eq) => {
    const revenue = bookings
      .filter((b) => b.equipment_id === eq.id && !['cancelled', 'rejected'].includes(b.status))
      .reduce((s, b) => s + Number(b.total_amount || 0), 0)
    const dieselCost = fuel
      .filter((f) => f.equipment_id === eq.id)
      .reduce((s, f) => s + Number(f.total_cost || 0), 0)
    const maintCost = maintenance
      .filter((m) => m.equipment_id === eq.id)
      .reduce((s, m) => s + Number(m.total_cost || 0), 0)
    const hours = jobs
      .filter((j) => j.equipment_id === eq.id && j.status === 'completed')
      .reduce((s, j) => s + Number(j.operating_hours || 0), 0)
    const acres = jobs
      .filter((j) => j.equipment_id === eq.id && j.status === 'completed')
      .reduce((s, j) => s + Number(j.area_covered || 0), 0)
    return {
      id: eq.id,
      name: eq.name,
      category: eq.category,
      status: eq.status,
      revenue,
      dieselCost,
      maintCost,
      netProfit: revenue - dieselCost - maintCost,
      hours,
      acres,
    }
  })

  // Section 4: Season filter (Soybean: Jun–Oct, Wheat: Nov–Mar)
  const seasonBookings = bookings.filter((b) => {
    if (season === 'all') return true
    const m = new Date(b.start_datetime).getMonth() + 1
    if (season === 'soybean') return m >= 6 && m <= 10
    if (season === 'wheat') return m >= 11 || m <= 3
    return true
  })
  const seasonPerformance = {
    season,
    bookings: seasonBookings.length,
    revenue: seasonBookings
      .filter((b) => !['cancelled', 'rejected'].includes(b.status))
      .reduce((s, b) => s + Number(b.total_amount || 0), 0),
    completedJobs: jobs.filter((j) => j.status === 'completed').length,
  }

  // Section 5: Collections & Farmer Dues
  const collections = {
    totalBilled: invoices.reduce((s, i) => s + Number(i.total_amount || 0), 0),
    totalCollected: payments.reduce((s, p) => s + Number(p.amount || 0), 0),
    outstanding: invoices.reduce((s, i) => s + Number(i.balance_amount || 0), 0),
    cashCollected: payments
      .filter((p) => p.payment_method === 'cash')
      .reduce((s, p) => s + Number(p.amount || 0), 0),
    upiCollected: payments
      .filter((p) => p.payment_method === 'upi')
      .reduce((s, p) => s + Number(p.amount || 0), 0),
    unpaidInvoices: invoices.filter((i) => Number(i.balance_amount || 0) > 0).length,
  }

  // Section 6: Operator Productivity
  const operatorProductivity = operators.map((op) => {
    const opJobs = jobs.filter((j) => j.operator_id === op.id && j.status === 'completed')
    const payoutDue = payouts
      .filter((p) => p.operator_id === op.id)
      .reduce((s, p) => s + Number(p.balance_amount || 0), 0)
    return {
      id: op.id,
      name: op.full_name,
      status: op.status,
      completedJobs: opJobs.length,
      workingHours: opJobs.reduce((s, j) => s + Number(j.operating_hours || 0), 0),
      areaCovered: opJobs.reduce((s, j) => s + Number(j.area_covered || 0), 0),
      payoutDue,
    }
  })

  // Section 7: Maintenance & Breakdowns
  const maintenanceSummary = {
    openBreakdowns: breakdowns.filter((b) => b.repair_status !== 'resolved').length,
    totalRepairCost: breakdowns.reduce((s, b) => s + Number(b.repair_cost || 0), 0),
    totalServiceCost: maintenance.reduce((s, m) => s + Number(m.total_cost || 0), 0),
    unavailableMachines: equipment.filter((e) => ['maintenance', 'breakdown'].includes(e.status)).length,
  }

  // Section 8: Subsidy Tracking
  const subsidySummary = {
    applications: subsidies.length,
    estimatedAmount: subsidies.reduce(
      (s, a) => s + Number(a.estimated_subsidy_amount ?? (Number(a.eligible_amount || 0) * Number(a.subsidy_percentage || 40)) / 100),
      0
    ),
    approvedAmount: subsidies.reduce((s, a) => s + Number(a.approved_amount || 0), 0),
    receivedAmount: subsidies.reduce((s, a) => s + Number(a.received_amount || 0), 0),
  }

  return NextResponse.json({
    operations,
    funnel,
    machineProfitability,
    seasonPerformance,
    collections,
    operatorProductivity,
    maintenanceSummary,
    subsidySummary,
  })
}
