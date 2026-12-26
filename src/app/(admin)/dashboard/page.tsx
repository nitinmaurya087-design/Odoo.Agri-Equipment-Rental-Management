'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  CalendarCheck,
  Clock,
  Download,
  Check,
  ArrowRight,
  Users,
  Tractor,
  Briefcase,
  Fuel,
  FileText,
  IndianRupee,
  AlertTriangle,
  Wrench,
  HardHat,
  Landmark,
  MapPin,
  BarChart3,
  Bell,
  Settings,
  Compass,
  CalendarClock,
  Wallet,
} from 'lucide-react'
import { motion } from 'framer-motion'
import {
  Segmented,
  KpiTile,
  MiniBars,
  Spark,
  MiniRing,
  Equaliser,
  Land,
  Gauge,
  MonthlyRevenueLensChart,
  FieldDemandHeatmap,
  StatusDonut,
  InfoDot,
  type FleetScope,
} from '@/components/demo/CorbelPrimitives'

interface OverviewData {
  totalFarmers?: number
  totalEquipment?: number
  smallToolsCount?: number
  fleetUtilizationPct?: number
  monthlyRevenueCur?: number[]
  monthlyRevenuePrev?: number[]
  monthlyBookings?: number[]
  demandMatrix?: number[][]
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
  maintenanceSummary: {
    openBreakdowns: number
    totalRepairCost: number
    totalServiceCost: number
    unavailableMachines: number
  }
}

const MODULE_LINKS = [
  { label: 'Farmers', href: '/farmers', icon: Users },
  { label: 'Villages & Fields', href: '/villages', icon: MapPin },
  { label: 'Bookings', href: '/bookings', icon: CalendarCheck },
  { label: 'Scheduling', href: '/scheduling', icon: CalendarClock },
  { label: 'Equipment', href: '/equipment', icon: Tractor },
  { label: 'Operators', href: '/operators', icon: HardHat },
  { label: 'Field Jobs', href: '/jobs', icon: Briefcase },
  { label: 'Small Tools', href: '/tools', icon: Wrench },
  { label: 'Maintenance', href: '/maintenance', icon: AlertTriangle },
  { label: 'Fuel / Diesel', href: '/fuel', icon: Fuel },
  { label: 'Invoices', href: '/invoices', icon: FileText },
  { label: 'Payments', href: '/payments', icon: IndianRupee },
  { label: 'Payouts', href: '/payouts', icon: Wallet },
  { label: 'Subsidies', href: '/subsidy', icon: Landmark },
  { label: 'Reports', href: '/reports', icon: BarChart3 },
  { label: 'Notifications', href: '/notifications', icon: Bell },
  { label: 'GPS Map', href: '/dashboard/map', icon: Compass },
  { label: 'Settings', href: '/settings', icon: Settings },
]

const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`

const EMPTY_MATRIX = [
  [0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0],
]

export default function DashboardPage() {
  const router = useRouter()
  const [scope, setScope] = useState<FleetScope>('all')
  const [data, setData] = useState<OverviewData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [exported, setExported] = useState(false)

  useEffect(() => {
    let active = true
    async function load() {
      const res = await fetch(`/api/dashboard/overview?season=all`, {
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
    const timer = setTimeout(() => { void load() }, 0)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [router])

  const machines = data?.machineProfitability || []
  const scopedMachines = machines.filter((m) => {
    const isTool = ['sprayer', 'other'].includes((m.category || '').toLowerCase())
    if (scope === 'heavy') return !isTool
    if (scope === 'tools') return isTool
    return true
  })

  const availableCount = scopedMachines.filter((m) => m.status === 'available').length
  const rentedCount = scopedMachines.filter((m) => m.status === 'rented').length
  const maintCount = scopedMachines.filter((m) => ['maintenance', 'breakdown'].includes(m.status)).length
  const totalScoped = scopedMachines.length
  const avgUtil = totalScoped > 0 ? Math.round((rentedCount / totalScoped) * 100) : 0

  const ops = data?.operations
  const col = data?.collections
  const funnel = data?.funnel
  const activeBookings = (funnel?.confirmed || 0) + (funnel?.pending || 0) + (funnel?.ongoing || 0)
  const totalBilled = col?.totalBilled || 0
  const outstandingDues = col?.outstanding || 0
  const revCur = data?.monthlyRevenueCur?.length === 12 ? data.monthlyRevenueCur : Array(12).fill(0)
  const revPrev = data?.monthlyRevenuePrev?.length === 12 ? data.monthlyRevenuePrev : Array(12).fill(0)
  const bookingsByMonth = data?.monthlyBookings?.length === 12 ? data.monthlyBookings : Array(12).fill(0)
  const demandMatrix = data?.demandMatrix?.length === 4 ? data.demandMatrix : EMPTY_MATRIX

  // Real composite operational score derived strictly from live database ratios
  const healthyRatio = totalScoped > 0 ? (totalScoped - maintCount) / totalScoped : 0
  const score = totalScoped > 0 ? Math.round(healthyRatio * 65 + (avgUtil / 100) * 35) : 0
  const scoreD = maintCount === 0 && totalScoped > 0 ? 1 : -maintCount

  const sparkValues = revCur.slice(-8)
  const sparkHasSignal = sparkValues.some((v) => v > 0)

  function handleExport() {
    if (!data) return
    const rows = [
      ['KrishiFleet OS', `Live PostgreSQL Export (${scope})`],
      [],
      ['Metric', 'Value'],
      ['Farmers', data.totalFarmers ?? 0],
      ['Equipment units (scoped)', totalScoped],
      ['Available machines', availableCount],
      ['Machines in use', rentedCount],
      ['Machines under maintenance/breakdown', maintCount],
      ['Active bookings', activeBookings],
      ['Season revenue (INR)', data.seasonPerformance.revenue],
      ['Total billed (INR)', totalBilled],
      ['Total collected (INR)', col?.totalCollected ?? 0],
      ['Pending dues (INR)', outstandingDues],
      ['Fleet utilization (%)', avgUtil],
    ]
    const csv = rows.map((r) => r.join(',')).join('\n')
    try {
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `krishifleet-live-${scope}.csv`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      /* ignore blocked downloads */
    }
    setExported(true)
    setTimeout(() => setExported(false), 1600)
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Top Action Strip */}
      <motion.div
        className="flex flex-wrap items-center justify-between gap-2.5"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <Segmented<FleetScope>
          label="Fleet scope"
          items={[
            { id: 'all', label: 'Overview' },
            { id: 'heavy', label: 'Heavy Fleet' },
            { id: 'tools', label: 'Small Tools' },
          ]}
          value={scope}
          onChange={setScope}
        />

        <p className="cb-faint flex items-center gap-1.5 text-[12.5px] max-md:hidden">
          <Clock size={14} aria-hidden="true" />
          Live PostgreSQL data · {data?.totalFarmers ?? 0} farmers · {ops?.availableOperators ?? 0} operators free
        </p>

        <div className="flex gap-2">
          <button
            type="button"
            className="cb-btn"
            onClick={() => router.push('/bookings')}
          >
            <CalendarCheck size={15} />
            Open Bookings
          </button>
          <button
            type="button"
            className="cb-btn cb-btn-ink"
            onClick={handleExport}
            disabled={!data}
          >
            {exported ? <Check size={15} /> : <Download size={15} />}
            Export
          </button>
        </div>
      </motion.div>

      {error && (
        <div className="rounded-2xl border border-amber-600/30 bg-amber-100/90 p-4 text-xs font-medium text-amber-950">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="grid grid-cols-12 gap-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="col-span-6 h-36 animate-pulse rounded-[26px] bg-[var(--cb-glass-2)] lg:col-span-3"
            />
          ))}
          <div className="col-span-12 h-72 animate-pulse rounded-[26px] bg-[var(--cb-glass-2)] lg:col-span-4" />
          <div className="col-span-12 h-72 animate-pulse rounded-[26px] bg-[var(--cb-glass-2)] lg:col-span-8" />
        </div>
      ) : (
        <div className="grid grid-cols-12 gap-4 max-sm:gap-3">
          {/* 4 Solid Corbel KPI Tiles backed by REAL PostgreSQL metrics */}
          <section aria-label="Key figures" className="col-span-12 grid grid-cols-2 gap-4 max-sm:gap-2.5 lg:grid-cols-4">
            <KpiTile
              i={0}
              tone="sky"
              label="Active Bookings"
              tip="Confirmed, pending, and ongoing bookings from PostgreSQL."
              value={activeBookings}
              format={(n) => String(Math.round(n))}
              delta={0}
              more="Manage bookings"
              onMore={() => router.push('/bookings')}
            >
              <MiniBars
                values={[
                  Math.max(2, funnel?.completed || 0),
                  Math.max(2, data?.seasonPerformance.bookings || 0),
                  Math.max(2, activeBookings),
                ]}
              />
            </KpiTile>

            <KpiTile
              i={1}
              tone="mint"
              label="Total Billed"
              tip="Total non-void invoice amount billed in PostgreSQL."
              value={totalBilled}
              format={inr}
              delta={0}
              more="View invoices & dues"
              onMore={() => router.push('/invoices')}
            >
              <Spark values={sparkHasSignal ? sparkValues : [0, 0, totalBilled, totalBilled]} />
            </KpiTile>

            <KpiTile
              i={2}
              tone="lemon"
              label="Fleet Utilization"
              tip="Percentage of scoped equipment currently rented out."
              value={avgUtil}
              format={(n) => `${Math.round(n)}%`}
              delta={0}
              more="Inspect equipment"
              onMore={() => router.push('/equipment')}
            >
              <MiniRing share={avgUtil / 100} />
            </KpiTile>

            <KpiTile
              i={3}
              tone="coral"
              label="Pending Dues"
              tip="Outstanding unpaid balance across active invoices."
              value={outstandingDues}
              format={inr}
              delta={0}
              more="Record payments"
              onMore={() => router.push('/payments')}
            >
              <Equaliser
                values={[
                  0.25,
                  col?.unpaidInvoices ? 0.65 : 0.15,
                  totalBilled > 0 ? Math.min(1, outstandingDues / totalBilled) : 0.1,
                  0.45,
                  0.35,
                  col?.unpaidInvoices ? 0.72 : 0.2,
                  0.3,
                  0.4,
                ]}
              />
            </KpiTile>
          </section>

          {/* Left 4-col Deep Forest Gauge Tile */}
          <Land
            i={1}
            className="cb-ocean col-span-12 flex flex-col p-5 max-sm:p-4 lg:col-span-4"
            label="Fleet performance"
          >
            <header className="mb-3 flex min-h-8 items-center">
              <h2 className="flex items-center gap-1.5 text-[15px] font-semibold">
                Fleet performance{' '}
                <InfoDot text="Computed from live operational machine ratio (65%) and active utilization (35%)." />
              </h2>
            </header>
            <Gauge score={score} scoreD={scoreD} />
            <div className="mt-4 grid gap-1">
              <h3 className="text-sm font-semibold">
                {totalScoped === 0
                  ? 'No equipment in scope'
                  : maintCount === 0
                    ? 'All machines operational'
                    : `${maintCount} unit${maintCount === 1 ? '' : 's'} under repair`}
              </h3>
              <p className="cb-muted text-[12.5px]">
                {`${availableCount} available · ${rentedCount} in use · ${funnel?.completed || 0} completed jobs · Season revenue ${inr(data?.seasonPerformance.revenue || 0)}.`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => router.push('/maintenance')}
              className="mt-auto inline-flex items-center gap-1.5 self-start pt-4 text-[12.5px] font-semibold underline decoration-[var(--cb-line-2)] underline-offset-[3px] hover:decoration-current"
            >
              View maintenance health <ArrowRight size={14} />
            </button>
          </Land>

          {/* Right 8-col Glass Revenue Chart with Travelling Lens */}
          <Land
            i={2}
            className="cb-pane col-span-12 p-5 max-sm:p-4 lg:col-span-8"
            label="Revenue"
          >
            <MonthlyRevenueLensChart
              dataCur={revCur}
              dataPrev={revPrev}
              bookingsByMonth={bookingsByMonth}
            />
          </Land>

          {/* Bottom Left 7-col Glass Heatmap */}
          <Land
            i={3}
            className="cb-pane col-span-12 p-5 max-sm:p-4 lg:col-span-7"
            label="Field demand by time"
          >
            <FieldDemandHeatmap matrix={demandMatrix} />
          </Land>

          {/* Bottom Right 5-col Glass Equipment Donut */}
          <Land
            i={4}
            className="cb-pane col-span-12 p-5 max-sm:p-4 lg:col-span-5"
            label="Equipment status"
          >
            <StatusDonut
              title="Equipment status"
              total={totalScoped}
              parts={[
                { label: 'Available', value: availableCount },
                { label: 'In Use', value: rentedCount },
                { label: 'In Maintenance', value: maintCount },
              ]}
            />
          </Land>

          {/* Compact Quick-Access Strip for All 17 Real Modules */}
          <Land
            i={5}
            className="cb-pane col-span-12 p-4 sm:p-5"
            label="All modules"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[14px] font-semibold">All 17 Business Modules</h2>
              <span className="cb-faint text-[11.5px]">Live PostgreSQL CRUD</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {MODULE_LINKS.map((item) => {
                const Icon = item.icon
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="cb-btn h-8 px-3 text-[12px]"
                  >
                    <Icon size={13} />
                    {item.label}
                  </Link>
                )
              })}
            </div>
          </Land>
        </div>
      )}
    </div>
  )
}
