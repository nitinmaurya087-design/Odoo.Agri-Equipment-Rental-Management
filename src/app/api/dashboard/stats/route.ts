import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const today = new Date().toISOString().slice(0, 10)

    const [
      farmersRes,
      equipmentRes,
      bookingsRes,
      todayJobsRes,
      invoicesRes,
      breakdownsRes,
    ] = await Promise.all([
      supabase.from('farmers').select('id', { count: 'exact', head: true }).eq('is_archived', false),
      supabase.from('equipment').select('id, status').eq('is_archived', false),
      supabase.from('bookings').select('id, status, total_amount, balance_amount'),
      supabase.from('jobs').select('id', { count: 'exact', head: true }).eq('job_date', today),
      supabase.from('invoices').select('total_amount, balance_amount').neq('status', 'void'),
      supabase.from('breakdown_reports').select('id', { count: 'exact', head: true }).neq('repair_status', 'resolved'),
    ])

    const eqList = equipmentRes.data || []
    const totalEquipment = eqList.length
    const availableEquipment = eqList.filter((e) => e.status === 'available').length
    const rentedEquipment = eqList.filter((e) => e.status === 'rented').length
    const utilizationPercent =
      totalEquipment > 0 ? Math.round((rentedEquipment / totalEquipment) * 100) : 0

    const bList = bookingsRes.data || []
    const activeBookings = bList.filter((b) => ['approved', 'ongoing'].includes(b.status)).length
    const pendingBookings = bList.filter((b) => b.status === 'pending').length

    const invList = invoicesRes.data || []
    const totalRevenue = invList.reduce((s, i) => s + Number(i.total_amount || 0), 0)
    const outstandingDues = invList.reduce((s, i) => s + Number(i.balance_amount || 0), 0)

    return NextResponse.json({
      totalFarmers: farmersRes.count || 0,
      totalEquipment,
      availableEquipment,
      rentedEquipment,
      utilizationPercent,
      activeBookings,
      pendingBookings,
      todaysJobs: todayJobsRes.count || 0,
      totalRevenue,
      outstandingDues,
      maintenanceAlerts: breakdownsRes.count || 0,
    })
  } catch {
    return NextResponse.json({ error: 'Failed to load dashboard stats' }, { status: 500 })
  }
}
