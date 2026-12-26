import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/api/auth'
import { query } from '@/lib/db'

export async function GET(request: Request) {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  const season = new URL(request.url).searchParams.get('season') || 'all'
  const today = new Date().toISOString().slice(0, 10)

  try {
    const [eqR, opR, bR, jR, fR, mR, brR, invR, payR, inqR, subR, payoutR, farmCountR, toolCountR] = await Promise.all([
      query<{ id: string; name: string; category: string; status: string }>('SELECT id, name, category, status FROM equipment WHERE is_archived = FALSE'),
      query<{ id: string; full_name: string; status: string }>('SELECT id, full_name, status FROM operators WHERE is_archived = FALSE'),
      query<{ id: string; equipment_id: string; status: string; total_amount: string; start_datetime: string }>('SELECT id, equipment_id, status, total_amount, start_datetime FROM bookings'),
      query<{ id: string; equipment_id: string; operator_id: string | null; job_date: string; status: string; operating_hours: string; area_covered: string }>('SELECT id, equipment_id, operator_id, job_date::text, status, operating_hours, area_covered FROM jobs'),
      query<{ equipment_id: string; total_cost: string }>('SELECT equipment_id, total_cost FROM fuel_entries WHERE is_archived = FALSE'),
      query<{ equipment_id: string; total_cost: string }>('SELECT equipment_id, total_cost FROM maintenance_records'),
      query<{ id: string; severity: string; repair_status: string; repair_cost: string }>('SELECT id, severity, repair_status, repair_cost FROM breakdown_reports'),
      query<{ total_amount: string; balance_amount: string; created_at: string }>("SELECT total_amount, balance_amount, created_at FROM invoices WHERE status <> 'void'"),
      query<{ amount: string; payment_method: string }>('SELECT amount, payment_method FROM payments WHERE is_reversed = FALSE'),
      query<{ status: string }>('SELECT status FROM enquiries'),
      query<{ eligible_amount: string; subsidy_percentage: string; estimated_subsidy_amount: string; approved_amount: string; received_amount: string }>('SELECT eligible_amount, subsidy_percentage, estimated_subsidy_amount, approved_amount, received_amount FROM subsidy_applications'),
      query<{ operator_id: string; balance_amount: string }>('SELECT operator_id, balance_amount FROM operator_payouts'),
      query<{ count: string }>('SELECT COUNT(*)::text AS count FROM farmers WHERE is_archived = FALSE'),
      query<{ count: string }>("SELECT COUNT(*)::text AS count FROM small_tools WHERE status = 'active'"),
    ])

    const equipment = eqR.rows
    const operators = opR.rows
    const bookings = bR.rows
    const jobs = jR.rows
    const fuel = fR.rows
    const maintenance = mR.rows
    const breakdowns = brR.rows
    const invoices = invR.rows
    const payments = payR.rows
    const enquiries = inqR.rows
    const subsidies = subR.rows
    const payouts = payoutR.rows

    const seasonBookings = bookings.filter((b) => {
      if (season === 'all') return true
      const m = new Date(b.start_datetime).getMonth() + 1
      if (season === 'soybean') return m >= 6 && m <= 10
      if (season === 'wheat') return m >= 11 || m <= 3
      return true
    })

    const currentYear = new Date().getFullYear()
    const prevYear = currentYear - 1
    const monthlyRevenueCur = Array(12).fill(0) as number[]
    const monthlyRevenuePrev = Array(12).fill(0) as number[]
    const monthlyBookings = Array(12).fill(0) as number[]
    const demandMatrix: number[][] = [
      [0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0],
    ]

    for (const b of bookings) {
      const dt = new Date(b.start_datetime)
      if (Number.isNaN(dt.getTime())) continue
      const m = dt.getMonth()
      const y = dt.getFullYear()
      const isCancelled = ['cancelled', 'rejected'].includes(b.status)
      if (!isCancelled) {
        if (y === currentYear) {
          monthlyRevenueCur[m] += Number(b.total_amount || 0)
        } else if (y === prevYear) {
          monthlyRevenuePrev[m] += Number(b.total_amount || 0)
        }
        monthlyBookings[m] += 1
        // 4 time bands x 7 weekdays (Mon=0..Sun=6)
        const dow = (dt.getDay() + 6) % 7
        const hr = dt.getHours()
        const band = hr < 9 ? 0 : hr < 13 ? 1 : hr < 17 ? 2 : 3
        demandMatrix[band][dow] += 1
      }
    }

    const totalEquipment = equipment.length
    const rentedCount = equipment.filter((e) => e.status === 'rented').length
    const totalFarmers = Number(farmCountR.rows[0]?.count || 0)
    const smallToolsCount = Number(toolCountR.rows[0]?.count || 0)

    return NextResponse.json({
      totalFarmers,
      totalEquipment,
      smallToolsCount,
      fleetUtilizationPct: totalEquipment > 0 ? Math.round((rentedCount / totalEquipment) * 100) : 0,
      monthlyRevenueCur,
      monthlyRevenuePrev,
      monthlyBookings,
      demandMatrix,
      operations: {
        jobsToday: jobs.filter((j) => j.job_date === today).length,
        pendingAllocations: bookings.filter((b) => b.status === 'pending').length,
        confirmedBookings: bookings.filter((b) => b.status === 'approved').length,
        availableMachines: equipment.filter((e) => e.status === 'available').length,
        machinesInUse: equipment.filter((e) => e.status === 'rented').length,
        machinesUnderRepair: equipment.filter((e) => ['maintenance', 'breakdown'].includes(e.status)).length,
        availableOperators: operators.filter((o) => o.status === 'available').length,
        delayedJobs: jobs.filter((j) => j.status === 'delayed').length,
        urgentBreakdowns: breakdowns.filter((b) => b.repair_status !== 'resolved' && ['high', 'critical'].includes(b.severity)).length,
      },
      funnel: {
        newEnquiries: enquiries.filter((i) => i.status === 'new').length,
        totalEnquiries: enquiries.length,
        confirmed: bookings.filter((b) => b.status === 'approved').length,
        pending: bookings.filter((b) => b.status === 'pending').length,
        ongoing: bookings.filter((b) => b.status === 'ongoing').length,
        completed: bookings.filter((b) => b.status === 'completed').length,
        cancelled: bookings.filter((b) => ['cancelled', 'rejected'].includes(b.status)).length,
      },
      machineProfitability: equipment.map((eq) => {
        const revenue = bookings.filter((b) => b.equipment_id === eq.id && !['cancelled', 'rejected'].includes(b.status)).reduce((s, b) => s + Number(b.total_amount || 0), 0)
        const dieselCost = fuel.filter((f) => f.equipment_id === eq.id).reduce((s, f) => s + Number(f.total_cost || 0), 0)
        const maintCost = maintenance.filter((m) => m.equipment_id === eq.id).reduce((s, m) => s + Number(m.total_cost || 0), 0)
        const hours = jobs.filter((j) => j.equipment_id === eq.id && j.status === 'completed').reduce((s, j) => s + Number(j.operating_hours || 0), 0)
        const acres = jobs.filter((j) => j.equipment_id === eq.id && j.status === 'completed').reduce((s, j) => s + Number(j.area_covered || 0), 0)
        return { id: eq.id, name: eq.name, category: eq.category, status: eq.status, revenue, dieselCost, maintCost, netProfit: revenue - dieselCost - maintCost, hours, acres }
      }),
      seasonPerformance: {
        season,
        bookings: seasonBookings.length,
        revenue: seasonBookings.filter((b) => !['cancelled', 'rejected'].includes(b.status)).reduce((s, b) => s + Number(b.total_amount || 0), 0),
        completedJobs: jobs.filter((j) => j.status === 'completed').length,
      },
      collections: {
        totalBilled: invoices.reduce((s, i) => s + Number(i.total_amount || 0), 0),
        totalCollected: payments.reduce((s, p) => s + Number(p.amount || 0), 0),
        outstanding: invoices.reduce((s, i) => s + Number(i.balance_amount || 0), 0),
        cashCollected: payments.filter((p) => p.payment_method === 'cash').reduce((s, p) => s + Number(p.amount || 0), 0),
        upiCollected: payments.filter((p) => p.payment_method === 'upi').reduce((s, p) => s + Number(p.amount || 0), 0),
        unpaidInvoices: invoices.filter((i) => Number(i.balance_amount || 0) > 0).length,
      },
      operatorProductivity: operators.map((op) => {
        const opJobs = jobs.filter((j) => j.operator_id === op.id && j.status === 'completed')
        return {
          id: op.id,
          name: op.full_name,
          status: op.status,
          completedJobs: opJobs.length,
          workingHours: opJobs.reduce((s, j) => s + Number(j.operating_hours || 0), 0),
          areaCovered: opJobs.reduce((s, j) => s + Number(j.area_covered || 0), 0),
          payoutDue: payouts.filter((p) => p.operator_id === op.id).reduce((s, p) => s + Number(p.balance_amount || 0), 0),
        }
      }),
      maintenanceSummary: {
        openBreakdowns: breakdowns.filter((b) => b.repair_status !== 'resolved').length,
        totalRepairCost: breakdowns.reduce((s, b) => s + Number(b.repair_cost || 0), 0),
        totalServiceCost: maintenance.reduce((s, m) => s + Number(m.total_cost || 0), 0),
        unavailableMachines: equipment.filter((e) => ['maintenance', 'breakdown'].includes(e.status)).length,
      },
      subsidySummary: {
        applications: subsidies.length,
        estimatedAmount: subsidies.reduce((s, a) => s + Number(a.estimated_subsidy_amount ?? 0), 0),
        approvedAmount: subsidies.reduce((s, a) => s + Number(a.approved_amount || 0), 0),
        receivedAmount: subsidies.reduce((s, a) => s + Number(a.received_amount || 0), 0),
      },
    })
  } catch {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 })
  }
}
