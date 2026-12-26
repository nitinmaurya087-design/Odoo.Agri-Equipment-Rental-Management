import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/api/auth'
import { query } from '@/lib/db'

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  try {
    const today = new Date().toISOString().slice(0, 10)
    const [farmers, eq, bk, jobs, inv, br] = await Promise.all([
      query<{ count: string }>('SELECT COUNT(*)::text AS count FROM farmers WHERE is_archived = FALSE'),
      query<{ status: string }>('SELECT status FROM equipment WHERE is_archived = FALSE'),
      query<{ status: string }>('SELECT status FROM bookings'),
      query<{ count: string }>('SELECT COUNT(*)::text AS count FROM jobs WHERE job_date = $1', [today]),
      query<{ total_amount: string; balance_amount: string }>("SELECT total_amount, balance_amount FROM invoices WHERE status <> 'void'"),
      query<{ count: string }>("SELECT COUNT(*)::text AS count FROM breakdown_reports WHERE repair_status <> 'resolved'"),
    ])

    const totalEquipment = eq.rows.length
    const availableEquipment = eq.rows.filter((e) => e.status === 'available').length
    const rentedEquipment = eq.rows.filter((e) => e.status === 'rented').length
    const totalRevenue = inv.rows.reduce((s, i) => s + Number(i.total_amount || 0), 0)
    const outstandingDues = inv.rows.reduce((s, i) => s + Number(i.balance_amount || 0), 0)

    return NextResponse.json({
      totalFarmers: Number(farmers.rows[0]?.count || 0),
      totalEquipment,
      availableEquipment,
      rentedEquipment,
      utilizationPercent: totalEquipment > 0 ? Math.round((rentedEquipment / totalEquipment) * 100) : 0,
      activeBookings: bk.rows.filter((b) => ['approved', 'ongoing'].includes(b.status)).length,
      pendingBookings: bk.rows.filter((b) => b.status === 'pending').length,
      todaysJobs: Number(jobs.rows[0]?.count || 0),
      totalRevenue,
      outstandingDues,
      maintenanceAlerts: Number(br.rows[0]?.count || 0),
    })
  } catch {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 })
  }
}
