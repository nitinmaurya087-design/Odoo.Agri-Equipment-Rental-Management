'use client'

import { useState, useMemo } from 'react'
import { Download, IndianRupee, CalendarCheck, Activity, AlertCircle } from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'
import { useDemo } from '@/components/demo/DemoContext'
import { DEMO_MONTHLY_REVENUE } from '@/lib/demo-data'
import { formatINR } from '@/lib/utils'
import { PageHeader, KpiCard, StatusBadge, SampleNotice } from '@/components/demo/DemoUI'

export default function DemoReportsPage() {
  const { equipment, invoices, showToast } = useDemo()
  const [range, setRange] = useState<'3m' | '6m'>('6m')

  const series = useMemo(
    () => (range === '3m' ? DEMO_MONTHLY_REVENUE.slice(-3) : DEMO_MONTHLY_REVENUE),
    [range]
  )

  const totalRevenue = series.reduce((s, m) => s + m.revenue, 0)
  const totalBookings = series.reduce((s, m) => s + m.bookings, 0)
  const totalPending = invoices.reduce((s, i) => s + Math.max(0, i.total - i.paidAmount), 0)
  const avgUtil =
    equipment.length > 0
      ? Math.round(equipment.reduce((s, e) => s + e.utilizationPct, 0) / equipment.length)
      : 0

  const utilData = equipment.map((e) => ({
    name: e.code,
    utilization: e.utilizationPct,
  }))

  const pendingInvoices = invoices.filter((i) => i.total - i.paidAmount > 0)

  function exportCSV() {
    const header = ['Month', 'Revenue (INR)', 'Bookings', 'Operating Cost (INR)']
    const rows = series.map((r) => [r.month, r.revenue, r.bookings, r.expenses].join(','))
    const csv = [header.join(','), ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `krishifleet-demo-report-${range}.csv`
    link.click()
    URL.revokeObjectURL(url)
    showToast('Sample report CSV downloaded.')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        subtitle="Revenue summaries, booking volume, fleet utilization, and outstanding farmer dues."
        action={
          <div className="flex items-center gap-2">
            <select
              value={range}
              onChange={(e) => setRange(e.target.value as '3m' | '6m')}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
            >
              <option value="3m">Last 3 Months</option>
              <option value="6m">Last 6 Months</option>
            </select>
            <button
              type="button"
              onClick={exportCSV}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
          </div>
        }
      />

      <SampleNotice text="All figures below are generated from clearly labelled sample demonstration data." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Period Revenue"
          value={formatINR(totalRevenue)}
          hint={range === '3m' ? 'Oct–Dec (Sample)' : 'Jul–Dec (Sample)'}
          icon={<IndianRupee className="h-5 w-5" />}
          tone="green"
        />
        <KpiCard
          label="Total Bookings"
          value={totalBookings}
          hint="Selected period"
          icon={<CalendarCheck className="h-5 w-5" />}
          tone="sky"
        />
        <KpiCard
          label="Avg Fleet Utilization"
          value={`${avgUtil}%`}
          hint={`${equipment.length} machines`}
          icon={<Activity className="h-5 w-5" />}
          tone="green"
        />
        <KpiCard
          label="Outstanding Dues"
          value={formatINR(totalPending)}
          hint={`${pendingInvoices.length} unpaid/partial`}
          icon={<AlertCircle className="h-5 w-5" />}
          tone={totalPending > 0 ? 'rose' : 'green'}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <h2 className="text-sm font-semibold text-slate-900">Revenue Summary (₹)</h2>
          <p className="text-xs text-slate-500 mb-4">Monthly sample revenue vs operating cost</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`}
                />
                <Tooltip formatter={(val) => [formatINR(Number(val)), '']} />
                <Bar dataKey="revenue" name="Revenue" fill="#16a34a" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expenses" name="Operating Cost" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <h2 className="text-sm font-semibold text-slate-900">Equipment Utilization (%)</h2>
          <p className="text-xs text-slate-500 mb-4">By fleet code</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={utilData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip formatter={(val) => [`${val}%`, 'Utilization']} />
                <Bar dataKey="utilization" fill="#0284c7" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-900">Outstanding Payments Summary</h2>
          <p className="text-xs text-slate-500">Invoices with balance due</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Invoice</th>
                <th className="px-4 py-3">Farmer</th>
                <th className="px-4 py-3">Village</th>
                <th className="px-4 py-3">Due Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Balance Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pendingInvoices.map((i) => (
                <tr key={i.id}>
                  <td className="px-5 py-3 font-semibold text-slate-900">{i.invoiceNo}</td>
                  <td className="px-4 py-3 text-slate-800">{i.farmerName}</td>
                  <td className="px-4 py-3 text-slate-600">{i.village}</td>
                  <td className="px-4 py-3 text-slate-600">{i.dueDate}</td>
                  <td className="px-4 py-3"><StatusBadge status={i.status} /></td>
                  <td className="px-5 py-3 text-right font-semibold text-rose-600">
                    {formatINR(Math.max(0, i.total - i.paidAmount))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
