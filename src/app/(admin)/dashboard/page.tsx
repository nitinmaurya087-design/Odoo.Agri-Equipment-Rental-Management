'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Tractor,
  CalendarCheck,
  HardHat,
  AlertTriangle,
  IndianRupee,
  Fuel,
  FileText,
  Landmark,
  Users,
  Briefcase,
  Wrench,
  Plus,
} from 'lucide-react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts'
import { formatINR } from '@/lib/utils'
import { PageHeader, StatCard, StatusBadge } from '@/components/ui/DataUI'

interface OverviewData {
  operations: {
    jobsToday: number
    pendingAllocations: number
    confirmedBookings: number
    availableMachines: number
    machinesInUse: number
    machinesUnderRepair: number
    availableOperators: number
    delayedJobs: number
    urgentBreakdowns: number
  }
  funnel: {
    newEnquiries: number
    totalEnquiries: number
    confirmed: number
    pending: number
    ongoing: number
    completed: number
    cancelled: number
  }
  machineProfitability: Array<{
    id: string
    name: string
    category: string
    status: string
    revenue: number
    dieselCost: number
    maintCost: number
    netProfit: number
    hours: number
    acres: number
  }>
  seasonPerformance: {
    season: string
    bookings: number
    revenue: number
    completedJobs: number
  }
  collections: {
    totalBilled: number
    totalCollected: number
    outstanding: number
    cashCollected: number
    upiCollected: number
    unpaidInvoices: number
  }
  operatorProductivity: Array<{
    id: string
    name: string
    status: string
    completedJobs: number
    workingHours: number
    areaCovered: number
    payoutDue: number
  }>
  maintenanceSummary: {
    openBreakdowns: number
    totalRepairCost: number
    totalServiceCost: number
    unavailableMachines: number
  }
  subsidySummary: {
    applications: number
    estimatedAmount: number
    approvedAmount: number
    receivedAmount: number
  }
}

const QUICK_ACTIONS = [
  { label: 'Register Farmer', href: '/farmers', icon: Users },
  { label: 'Create Booking', href: '/bookings', icon: CalendarCheck },
  { label: 'Allocate Fleet', href: '/scheduling', icon: Tractor },
  { label: 'Schedule Job', href: '/jobs', icon: Briefcase },
  { label: 'Record Fuel', href: '/fuel', icon: Fuel },
  { label: 'Generate Invoice', href: '/invoices', icon: FileText },
  { label: 'Record Payment', href: '/payments', icon: IndianRupee },
  { label: 'Report Breakdown', href: '/maintenance', icon: AlertTriangle },
  { label: 'Issue Small Tool', href: '/tools', icon: Wrench },
  { label: 'Operator Payout', href: '/payouts', icon: HardHat },
  { label: 'Subsidy Claim', href: '/subsidy', icon: Landmark },
]

export default function DashboardPage() {
  const router = useRouter()
  const [season, setSeason] = useState<'all' | 'soybean' | 'wheat'>('all')
  const [data, setData] = useState<OverviewData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    async function load() {
      const res = await fetch(`/api/dashboard/overview?season=${season}`, {
        credentials: 'same-origin',
        cache: 'no-store',
      }).catch(() => null)
      if (!active) return
      if (!res) {
        setError('Unable to reach the dashboard API. Please ensure the local server is running.')
        setLoading(false)
        return
      }
      if (res.status === 401) {
        setError('Your session has expired. Redirecting to sign in...')
        setLoading(false)
        router.replace('/login?next=%2Fdashboard')
        return
      }
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null
        setError(
          body?.error ||
            'Unable to load live dashboard metrics. Verify PostgreSQL database connectivity.'
        )
        setLoading(false)
        return
      }
      const json = (await res.json()) as OverviewData
      setData(json)
      setError(null)
      setLoading(false)
    }
    const t = setTimeout(() => { void load() }, 0)
    return () => {
      active = false
      clearTimeout(t)
    }
  }, [season, router])

  const ops = data?.operations
  const funnel = data?.funnel
  const col = data?.collections
  const maint = data?.maintenanceSummary
  const sub = data?.subsidySummary

  return (
    <div className="space-y-6">
      <PageHeader
        title="KrishiFleet OS — Control Center"
        description="Real-time operational metrics across all 17 KrishiFleet OS modules"
        actions={
          <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 p-1">
            {(['all', 'soybean', 'wheat'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setSeason(s)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition ${
                  season === s
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:bg-white/5'
                }`}
              >
                {s === 'all' ? 'All Seasons' : `${s} Season`}
              </button>
            ))}
          </div>
        }
      />

      {error && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
          {error}
        </div>
      )}

      {/* Quick Actions Bar */}
      <div className="flex flex-wrap gap-2">
        {QUICK_ACTIONS.map((qa) => {
          const Icon = qa.icon
          return (
            <Link
              key={qa.label}
              href={qa.href}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-medium text-slate-200 hover:border-emerald-500/40 hover:text-emerald-300 transition"
            >
              <Icon className="h-3.5 w-3.5 text-emerald-400" />
              {qa.label}
            </Link>
          )
        })}
      </div>

      {/* SECTION 1 — Today's Operations */}
      <section className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          1. Today&apos;s Operations
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <Link href="/jobs"><StatCard label="Jobs Today" value={loading ? '—' : ops?.jobsToday ?? 0} accent="emerald" /></Link>
          <Link href="/bookings"><StatCard label="Pending Alloc." value={loading ? '—' : ops?.pendingAllocations ?? 0} accent="amber" /></Link>
          <Link href="/equipment"><StatCard label="Avail. Machines" value={loading ? '—' : ops?.availableMachines ?? 0} subtext={`${ops?.machinesInUse ?? 0} in use`} accent="cyan" /></Link>
          <Link href="/operators"><StatCard label="Avail. Operators" value={loading ? '—' : ops?.availableOperators ?? 0} accent="emerald" /></Link>
          <Link href="/maintenance"><StatCard label="Urgent Breakdowns" value={loading ? '—' : ops?.urgentBreakdowns ?? 0} subtext={`${ops?.machinesUnderRepair ?? 0} under repair`} accent="rose" /></Link>
        </div>
      </section>

      {/* SECTION 2 & 4 — Booking Funnel + Season Performance */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">2. Booking Funnel</h2>
            <Link href="/bookings" className="text-xs text-emerald-400 hover:underline">Manage →</Link>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-white/5 p-3">
              <p className="text-lg font-bold text-cyan-300">{loading ? '—' : funnel?.newEnquiries ?? 0}</p>
              <p className="text-[10px] text-slate-400">New Enquiries</p>
            </div>
            <div className="rounded-xl bg-white/5 p-3">
              <p className="text-lg font-bold text-amber-300">{loading ? '—' : funnel?.pending ?? 0}</p>
              <p className="text-[10px] text-slate-400">Waitlisted / Pending</p>
            </div>
            <div className="rounded-xl bg-white/5 p-3">
              <p className="text-lg font-bold text-emerald-400">{loading ? '—' : funnel?.confirmed ?? 0}</p>
              <p className="text-[10px] text-slate-400">Confirmed</p>
            </div>
            <div className="rounded-xl bg-white/5 p-3">
              <p className="text-lg font-bold text-white">{loading ? '—' : funnel?.ongoing ?? 0}</p>
              <p className="text-[10px] text-slate-400">Ongoing</p>
            </div>
            <div className="rounded-xl bg-white/5 p-3">
              <p className="text-lg font-bold text-emerald-300">{loading ? '—' : funnel?.completed ?? 0}</p>
              <p className="text-[10px] text-slate-400">Completed</p>
            </div>
            <div className="rounded-xl bg-white/5 p-3">
              <p className="text-lg font-bold text-rose-300">{loading ? '—' : funnel?.cancelled ?? 0}</p>
              <p className="text-[10px] text-slate-400">Cancelled</p>
            </div>
          </div>
        </section>

        <section className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">
              4. Season Performance ({season === 'all' ? 'All' : season.toUpperCase()})
            </h2>
            <Link href="/reports" className="text-xs text-emerald-400 hover:underline">Reports →</Link>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <StatCard label="Bookings" value={loading ? '—' : data?.seasonPerformance.bookings ?? 0} accent="cyan" />
            <StatCard label="Revenue" value={loading ? '—' : formatINR(data?.seasonPerformance.revenue ?? 0)} accent="emerald" />
            <StatCard label="Jobs Done" value={loading ? '—' : data?.seasonPerformance.completedJobs ?? 0} accent="amber" />
          </div>
          <p className="text-[11px] text-slate-400">
            Soybean window: Jun–Oct • Wheat window: Nov–Mar. Rates configurable in DB (`service_rates`).
          </p>
        </section>
      </div>

      {/* SECTION 3 — Machine Profitability */}
      <section className="glass-card rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">3. Machine Profitability (Actual Revenue − Diesel − Maintenance)</h2>
          <Link href="/fuel" className="text-xs text-emerald-400 hover:underline">Log Fuel →</Link>
        </div>
        {(data?.machineProfitability.length ?? 0) === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400">
            No equipment records found.{' '}
            <Link href="/equipment" className="inline-flex items-center gap-1 text-emerald-400 underline">
              <Plus className="h-3 w-3" /> Add Equipment
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.machineProfitability || []}>
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px' }} />
                  <Bar dataKey="revenue" fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="dieselCost" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="maintCost" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400">
                    <th className="pb-2">Machine</th>
                    <th className="pb-2">Revenue</th>
                    <th className="pb-2">Diesel</th>
                    <th className="pb-2">Maint.</th>
                    <th className="pb-2">Net</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {data?.machineProfitability.map((m) => (
                    <tr key={m.id}>
                      <td className="py-2.5 text-white font-medium">{m.name}</td>
                      <td className="py-2.5 text-emerald-300">{formatINR(m.revenue)}</td>
                      <td className="py-2.5 text-amber-300">{formatINR(m.dieselCost)}</td>
                      <td className="py-2.5 text-rose-300">{formatINR(m.maintCost)}</td>
                      <td className="py-2.5 font-semibold text-white">{formatINR(m.netProfit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* SECTION 5 — Collections & Farmer Dues */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            5. Collections & Farmer Dues (GST-Free Default)
          </h2>
          <Link href="/payments" className="text-xs text-emerald-400 hover:underline">Open Ledger →</Link>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total Billed" value={loading ? '—' : formatINR(col?.totalBilled ?? 0)} accent="cyan" />
          <StatCard label="Total Collected" value={loading ? '—' : formatINR(col?.totalCollected ?? 0)} subtext={`Cash: ${formatINR(col?.cashCollected ?? 0)} • UPI: ${formatINR(col?.upiCollected ?? 0)}`} accent="emerald" />
          <StatCard label="Outstanding Dues" value={loading ? '—' : formatINR(col?.outstanding ?? 0)} subtext={`${col?.unpaidInvoices ?? 0} pending invoices`} accent="amber" />
          <StatCard label="Maintenance & Repair" value={loading ? '—' : formatINR((maint?.totalRepairCost ?? 0) + (maint?.totalServiceCost ?? 0))} subtext={`${maint?.openBreakdowns ?? 0} open tickets`} accent="rose" />
        </div>
      </section>

      {/* SECTION 6, 7 & 8 — Operator Productivity & Subsidy Tracking */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="glass-card rounded-2xl p-5 lg:col-span-2 overflow-x-auto">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-white">6. Operator Productivity</h2>
            <Link href="/payouts" className="text-xs text-emerald-400 hover:underline">Payouts →</Link>
          </div>
          {(data?.operatorProductivity.length ?? 0) === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">No operators recorded yet.</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="pb-2">Operator</th>
                  <th className="pb-2">Jobs</th>
                  <th className="pb-2">Hours</th>
                  <th className="pb-2">Acres</th>
                  <th className="pb-2">Payout Due</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {data?.operatorProductivity.map((op) => (
                  <tr key={op.id}>
                    <td className="py-2.5 text-white font-medium">{op.name}</td>
                    <td className="py-2.5 text-slate-300">{op.completedJobs}</td>
                    <td className="py-2.5 text-slate-300">{op.workingHours}</td>
                    <td className="py-2.5 text-slate-300">{op.areaCovered}</td>
                    <td className="py-2.5 text-amber-300">{formatINR(op.payoutDue)}</td>
                    <td className="py-2.5"><StatusBadge status={op.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="glass-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">8. Harvester Subsidy (40% Est.)</h2>
            <Link href="/subsidy" className="text-xs text-emerald-400 hover:underline">View →</Link>
          </div>
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between rounded-xl bg-white/5 p-3">
              <span className="text-slate-400">Applications</span>
              <span className="font-semibold text-white">{loading ? '—' : sub?.applications ?? 0}</span>
            </div>
            <div className="flex justify-between rounded-xl bg-white/5 p-3">
              <span className="text-slate-400">Indicative Eligible</span>
              <span className="font-semibold text-cyan-300">{loading ? '—' : formatINR(sub?.estimatedAmount ?? 0)}</span>
            </div>
            <div className="flex justify-between rounded-xl bg-white/5 p-3">
              <span className="text-slate-400">Approved</span>
              <span className="font-semibold text-amber-300">{loading ? '—' : formatINR(sub?.approvedAmount ?? 0)}</span>
            </div>
            <div className="flex justify-between rounded-xl bg-white/5 p-3">
              <span className="text-slate-400">Received</span>
              <span className="font-semibold text-emerald-400">{loading ? '—' : formatINR(sub?.receivedAmount ?? 0)}</span>
            </div>
          </div>
          <p className="text-[10px] text-slate-500">
            40% figure is a configurable estimate only — not guaranteed government approval.
          </p>
        </section>
      </div>
    </div>
  )
}
