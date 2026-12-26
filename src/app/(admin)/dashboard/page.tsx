'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Users,
  CalendarCheck,
  Tractor,
  IndianRupee,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Plus,
  Fuel,
  FileText,
} from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { createClient } from '@/lib/supabase/client'
import { formatINR, formatIndianDate } from '@/lib/utils'
import { PageHeader, StatCard, StatusBadge } from '@/components/ui/DataUI'
import { Tractor3DShowcase } from '@/components/three/Tractor3DShowcase'

const COLORS = ['#10b981', '#06b6d4', '#f59e0b', '#f43f5e', '#8b5cf6']

export default function DashboardPage() {
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    totalFarmers: 0,
    activeBookings: 0,
    pendingBookings: 0,
    availableEquipment: 0,
    rentedEquipment: 0,
    completedJobs: 0,
    totalRevenue: 0,
    pendingPayments: 0,
    maintenanceExpenses: 0,
    breakdownAlerts: 0,
  })
  const [recentBookings, setRecentBookings] = useState<Array<{
    id: string
    booking_code: string
    status: string
    total_amount: number
    start_datetime: string
    farmer?: { full_name: string } | null
    equipment?: { name: string } | null
  }>>([])
  const [categoryData, setCategoryData] = useState<{ name: string; value: number }[]>([])
  const [revenueTrend, setRevenueTrend] = useState<{ month: string; revenue: number }[]>([])

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true)
      const supabase = createClient()

      const [
        farmersRes,
        equipmentRes,
        bookingsRes,
        jobsRes,
        maintenanceRes,
        breakdownsRes,
      ] = await Promise.all([
        supabase.from('farmers').select('id', { count: 'exact', head: true }).eq('is_archived', false),
        supabase.from('equipment').select('id, category, status').eq('is_archived', false),
        supabase
          .from('bookings')
          .select('id, booking_code, status, total_amount, balance_amount, start_datetime, farmer:farmers(full_name), equipment:equipment(name)')
          .order('created_at', { ascending: false })
          .limit(50),
        supabase.from('jobs').select('id', { count: 'exact', head: true }).eq('status', 'completed'),
        supabase.from('maintenance_records').select('total_cost'),
        supabase.from('breakdown_reports').select('id', { count: 'exact', head: true }).neq('repair_status', 'resolved'),
      ])

      const equipmentList = equipmentRes.data || []
      const bookingsList = (bookingsRes.data || []) as unknown as Array<{
        id: string
        booking_code: string
        status: string
        total_amount: number
        balance_amount: number
        start_datetime: string
        farmer?: { full_name: string } | null
        equipment?: { name: string } | null
      }>

      const availableEquipment = equipmentList.filter((e) => e.status === 'available').length
      const rentedEquipment = equipmentList.filter((e) => e.status === 'rented').length
      const activeBookings = bookingsList.filter((b) => ['approved', 'ongoing'].includes(b.status)).length
      const pendingBookings = bookingsList.filter((b) => b.status === 'pending').length

      const totalRevenue = bookingsList
        .filter((b) => b.status !== 'cancelled' && b.status !== 'rejected')
        .reduce((sum, b) => sum + Number(b.total_amount || 0), 0)

      const pendingPayments = bookingsList
        .filter((b) => b.status !== 'cancelled' && b.status !== 'rejected')
        .reduce((sum, b) => sum + Number(b.balance_amount || 0), 0)

      const maintenanceExpenses = (maintenanceRes.data || []).reduce(
        (sum, m) => sum + Number(m.total_cost || 0),
        0
      )

      // Category distribution
      const catCounts: Record<string, number> = {}
      equipmentList.forEach((e) => {
        catCounts[e.category] = (catCounts[e.category] || 0) + 1
      })
      setCategoryData(
        Object.entries(catCounts).map(([name, value]) => ({
          name: name.replace(/_/g, ' '),
          value,
        }))
      )

      // Monthly revenue trend from bookings
      const monthlyMap: Record<string, number> = {}
      bookingsList.forEach((b) => {
        const d = new Date(b.start_datetime)
        if (!Number.isNaN(d.getTime())) {
          const key = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' })
          monthlyMap[key] = (monthlyMap[key] || 0) + Number(b.total_amount || 0)
        }
      })
      setRevenueTrend(
        Object.entries(monthlyMap).map(([month, revenue]) => ({ month, revenue }))
      )

      setStats({
        totalFarmers: farmersRes.count || 0,
        activeBookings,
        pendingBookings,
        availableEquipment,
        rentedEquipment,
        completedJobs: jobsRes.count || 0,
        totalRevenue,
        pendingPayments,
        maintenanceExpenses,
        breakdownAlerts: breakdownsRes.count || 0,
      })

      setRecentBookings(bookingsList.slice(0, 6))
      setLoading(false)
    }

    loadDashboard()
  }, [])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operations Dashboard"
        description="Real-time overview of machinery rentals, field work, and financial performance"
        actions={
          <>
            <Link
              href="/bookings"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 hover:brightness-110 transition"
            >
              <Plus className="h-3.5 w-3.5" /> New Booking
            </Link>
            <Link
              href="/fuel"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 transition"
            >
              <Fuel className="h-3.5 w-3.5 text-cyan-400" /> Log Fuel
            </Link>
            <Link
              href="/invoices"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 transition"
            >
              <FileText className="h-3.5 w-3.5 text-emerald-400" /> New Invoice
            </Link>
          </>
        }
      />

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Revenue"
          value={loading ? '—' : formatINR(stats.totalRevenue)}
          subtext={`Pending: ${formatINR(stats.pendingPayments)}`}
          icon={<IndianRupee className="h-5 w-5" />}
          accent="emerald"
        />
        <StatCard
          label="Active Bookings"
          value={loading ? '—' : stats.activeBookings}
          subtext={`${stats.pendingBookings} pending approval`}
          icon={<CalendarCheck className="h-5 w-5" />}
          accent="cyan"
        />
        <StatCard
          label="Fleet Availability"
          value={loading ? '—' : `${stats.availableEquipment} Available`}
          subtext={`${stats.rentedEquipment} currently rented`}
          icon={<Tractor className="h-5 w-5" />}
          accent="emerald"
        />
        <StatCard
          label="Maintenance & Alerts"
          value={loading ? '—' : `${stats.breakdownAlerts} Active`}
          subtext={`Maint. spend: ${formatINR(stats.maintenanceExpenses)}`}
          icon={<AlertTriangle className="h-5 w-5" />}
          accent="rose"
        />
      </div>

      {/* Secondary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Registered Farmers"
          value={loading ? '—' : stats.totalFarmers}
          icon={<Users className="h-5 w-5" />}
          accent="cyan"
        />
        <StatCard
          label="Completed Field Jobs"
          value={loading ? '—' : stats.completedJobs}
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="emerald"
        />
        <StatCard
          label="Pending Approvals"
          value={loading ? '—' : stats.pendingBookings}
          icon={<Clock className="h-5 w-5" />}
          accent="amber"
        />
      </div>

      {/* Charts + 3D Showcase */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="glass-card rounded-2xl p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold text-white mb-4">Revenue Trend (₹)</h2>
          <div className="h-64 w-full">
            {revenueTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueTrend}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '12px',
                    }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#10b981" fill="url(#revGrad)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                No booking revenue data recorded yet.
              </div>
            )}
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-white">3D Fleet Showcase</h2>
            <p className="text-xs text-slate-400">Interactive machinery preview</p>
          </div>
          <Tractor3DShowcase className="h-56 w-full" />
        </div>
      </div>

      {/* Recent Bookings + Category Distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="glass-card rounded-2xl p-5 lg:col-span-2 overflow-x-auto">
          <h2 className="text-sm font-semibold text-white mb-4">Recent Bookings</h2>
          {recentBookings.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">No bookings found.</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="pb-2.5 font-medium">Code</th>
                  <th className="pb-2.5 font-medium">Farmer</th>
                  <th className="pb-2.5 font-medium">Equipment</th>
                  <th className="pb-2.5 font-medium">Date</th>
                  <th className="pb-2.5 font-medium">Amount</th>
                  <th className="pb-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {recentBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-white/5">
                    <td className="py-3 font-mono text-emerald-300">{b.booking_code}</td>
                    <td className="py-3 text-slate-200">{b.farmer?.full_name || '—'}</td>
                    <td className="py-3 text-slate-300">{b.equipment?.name || '—'}</td>
                    <td className="py-3 text-slate-400">{formatIndianDate(b.start_datetime)}</td>
                    <td className="py-3 font-medium text-white">{formatINR(b.total_amount)}</td>
                    <td className="py-3">
                      <StatusBadge status={b.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="glass-card rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-white mb-4">Equipment Categories</h2>
          <div className="h-56 w-full">
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={categoryData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={75}>
                    {categoryData.map((_, idx) => (
                      <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                Add equipment to view distribution.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
