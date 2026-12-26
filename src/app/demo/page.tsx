'use client'

import Link from 'next/link'
import {
  Users,
  Tractor,
  CalendarCheck,
  CheckCircle2,
  IndianRupee,
  Clock,
  Activity,
  Plus,
  HardHat,
  ReceiptIndianRupee,
  ArrowRight,
  Wrench,
} from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'
import { useDemo } from '@/components/demo/DemoContext'
import { DEMO_MONTHLY_REVENUE } from '@/lib/demo-data'
import { formatINR } from '@/lib/utils'
import { KpiCard, PageHeader, StatusBadge, SampleNotice } from '@/components/demo/DemoUI'

export default function DemoOverviewPage() {
  const { farmers, equipment, bookings, jobs, invoices, activities } = useDemo()

  const activeBookings = bookings.filter(
    (b) => b.status === 'Confirmed' || b.status === 'In Progress' || b.status === 'Pending'
  ).length
  const availableEquipment = equipment.filter((e) => e.status === 'Available').length
  const bookedEquipment = equipment.filter((e) => e.status === 'Booked').length
  const maintenanceEquipment = equipment.filter((e) => e.status === 'In Maintenance').length

  const monthlyRevenue = DEMO_MONTHLY_REVENUE[DEMO_MONTHLY_REVENUE.length - 1].revenue
  const pendingPayments = invoices.reduce((sum, inv) => sum + Math.max(0, inv.total - inv.paidAmount), 0)
  const avgUtilization =
    equipment.length > 0
      ? Math.round(equipment.reduce((sum, e) => sum + e.utilizationPct, 0) / equipment.length)
      : 0

  const statusData = [
    { name: 'Available', value: availableEquipment, color: '#16a34a' },
    { name: 'Booked', value: bookedEquipment, color: '#0284c7' },
    { name: 'In Maintenance', value: maintenanceEquipment, color: '#e11d48' },
  ].filter((d) => d.value > 0)

  const upcomingJobs = jobs.filter((j) => j.status !== 'Completed')

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operations Overview"
        subtitle="Real-time summary of farmers, fleet utilization, bookings, field jobs, and pending dues (Sample Data)."
        action={
          <Link
            href="/demo/bookings"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 transition"
          >
            <Plus className="h-4 w-4" />
            New Booking
          </Link>
        }
      />

      <SampleNotice />

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-2">
        {[
          { href: '/demo/farmers', label: 'Add Farmer', icon: Users },
          { href: '/demo/equipment', label: 'Add Equipment', icon: Tractor },
          { href: '/demo/bookings', label: 'Create Booking', icon: CalendarCheck },
          { href: '/demo/operators', label: 'Assign Operator', icon: HardHat },
          { href: '/demo/billing', label: 'Create Invoice', icon: ReceiptIndianRupee },
        ].map((qa) => {
          const Icon = qa.icon
          return (
            <Link
              key={qa.label}
              href={qa.href}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 transition"
            >
              <Icon className="h-3.5 w-3.5 text-emerald-600" />
              {qa.label}
            </Link>
          )
        })}
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Total Farmers"
          value={farmers.length}
          hint="Registered across 5 sample villages"
          icon={<Users className="h-5 w-5" />}
          tone="green"
        />
        <KpiCard
          label="Total Equipment"
          value={equipment.length}
          hint={`${availableEquipment} available right now`}
          icon={<Tractor className="h-5 w-5" />}
          tone="sky"
        />
        <KpiCard
          label="Active Bookings"
          value={activeBookings}
          hint={`${bookings.length} total bookings`}
          icon={<CalendarCheck className="h-5 w-5" />}
          tone="amber"
        />
        <KpiCard
          label="Available Equipment"
          value={availableEquipment}
          hint={`${maintenanceEquipment} in maintenance`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="green"
        />
        <KpiCard
          label="Monthly Revenue (Dec)"
          value={formatINR(monthlyRevenue)}
          hint="GST-free agri rental billing"
          icon={<IndianRupee className="h-5 w-5" />}
          tone="green"
        />
        <KpiCard
          label="Pending Payments"
          value={formatINR(pendingPayments)}
          hint={`${invoices.filter((i) => i.status !== 'Paid').length} open invoices`}
          icon={<Clock className="h-5 w-5" />}
          tone="rose"
        />
        <KpiCard
          label="Equipment Utilization"
          value={`${avgUtilization}%`}
          hint="Fleet average (sample period)"
          icon={<Activity className="h-5 w-5" />}
          tone="sky"
        />
        <KpiCard
          label="Maintenance Alerts"
          value={maintenanceEquipment}
          hint="Units requiring attention"
          icon={<Wrench className="h-5 w-5" />}
          tone={maintenanceEquipment > 0 ? 'rose' : 'green'}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Revenue vs Operating Cost</h2>
              <p className="text-xs text-slate-500">6-month sample trend (INR ₹)</p>
            </div>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
              Sample Series
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={DEMO_MONTHLY_REVENUE}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16a34a" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`}
                />
                <Tooltip
                  formatter={(val) => [formatINR(Number(val)), '']}
                  contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0', fontSize: 12 }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke="#16a34a"
                  strokeWidth={2.5}
                  fill="url(#revGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="expenses"
                  name="Operating Cost"
                  stroke="#94a3b8"
                  strokeWidth={2}
                  fill="transparent"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Equipment Status Distribution</h2>
            <p className="text-xs text-slate-500">Live count from {equipment.length} fleet units</p>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={4}
                >
                  {statusData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0', fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-4 text-xs">
            {statusData.map((s) => (
              <div key={s.name} className="flex items-center gap-1.5 text-slate-600">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                <span>{s.name}:</span>
                <span className="font-semibold text-slate-900">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Booking Trend + Activities */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Booking Trend</h2>
            <p className="text-xs text-slate-500">Monthly rental bookings (Sample)</p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={DEMO_MONTHLY_REVENUE}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0', fontSize: 12 }} />
                <Bar dataKey="bookings" name="Bookings" fill="#15803d" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-5">
          <h2 className="text-sm font-semibold text-slate-900">Recent Activities</h2>
          <p className="text-xs text-slate-500 mb-4">Latest sample operational updates</p>
          <div className="space-y-3">
            {activities.slice(0, 5).map((act) => (
              <div key={act.id} className="flex items-start gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-800 truncate">{act.title}</p>
                    <span className="shrink-0 text-[10px] text-slate-400">{act.time}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">{act.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tables Row: Recent Bookings & Upcoming Jobs */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden xl:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Recent Bookings</h2>
              <p className="text-xs text-slate-500">Latest equipment reservations</p>
            </div>
            <Link
              href="/demo/bookings"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-5 py-3">Booking</th>
                  <th className="px-4 py-3">Farmer</th>
                  <th className="px-4 py-3">Equipment</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.slice(0, 5).map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-semibold text-slate-900 whitespace-nowrap">{b.bookingNo}</td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{b.farmerName}</td>
                    <td className="px-4 py-3 text-slate-600">{b.equipmentName}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">{formatINR(b.amount)}</td>
                    <td className="px-5 py-3"><StatusBadge status={b.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden xl:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Upcoming Field Jobs</h2>
              <p className="text-xs text-slate-500">Scheduled & active dispatches</p>
            </div>
            <Link
              href="/demo/operators"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
            >
              Manage <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {upcomingJobs.length === 0 ? (
              <p className="px-5 py-8 text-center text-xs text-slate-500">No upcoming jobs queued.</p>
            ) : (
              upcomingJobs.map((j) => (
                <div key={j.id} className="flex items-start justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900">{j.jobNo} · {j.farmerName}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500 truncate">
                      {j.equipmentName} · {j.operatorName}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {j.scheduledDate} · {j.village}
                    </p>
                  </div>
                  <StatusBadge status={j.status} />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
