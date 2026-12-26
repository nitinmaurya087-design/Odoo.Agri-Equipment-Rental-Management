'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { CalendarCheck, Clock, Download, Check, ArrowRight } from 'lucide-react'
import { motion } from 'framer-motion'
import { useDemo } from '@/components/demo/DemoContext'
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

const REV_2026: Record<FleetScope, number[]> = {
  all: [92000, 108000, 126000, 114000, 138000, 152000, 118000, 142000, 165000, 214000, 248000, 196500],
  heavy: [78000, 91000, 106000, 96000, 116000, 128000, 98000, 120000, 139000, 182000, 212000, 166500],
  tools: [14000, 17000, 20000, 18000, 22000, 24000, 20000, 22000, 26000, 32000, 36000, 30000],
}

const REV_2025: Record<FleetScope, number[]> = {
  all: [74000, 86000, 101000, 95000, 112000, 124000, 98000, 118000, 132000, 176000, 198000, 162000],
  heavy: [62000, 72000, 85000, 80000, 94000, 104000, 82000, 99000, 110000, 148000, 168000, 136000],
  tools: [12000, 14000, 16000, 15000, 18000, 20000, 16000, 19000, 22000, 28000, 30000, 26000],
}

const BOOKINGS_BY_MONTH = [19, 22, 27, 25, 31, 34, 24, 31, 36, 48, 54, 42]

const DEMAND_MATRIX: Record<FleetScope, number[][]> = {
  all: [
    [5, 6, 4, 7, 6, 8, 5],
    [11, 10, 12, 13, 10, 15, 14],
    [9, 8, 10, 11, 12, 13, 10],
    [4, 5, 6, 5, 7, 6, 3],
  ],
  heavy: [
    [4, 5, 3, 6, 5, 6, 4],
    [8, 7, 9, 10, 7, 11, 10],
    [6, 5, 7, 8, 9, 9, 7],
    [2, 3, 4, 3, 5, 4, 2],
  ],
  tools: [
    [1, 1, 1, 1, 1, 2, 1],
    [3, 3, 3, 3, 3, 4, 4],
    [3, 3, 3, 3, 3, 4, 3],
    [2, 2, 2, 2, 2, 2, 1],
  ],
}

const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`

export default function DemoOverviewPage() {
  const router = useRouter()
  const { equipment, bookings, invoices, farmers, showToast } = useDemo()
  const [scope, setScope] = useState<FleetScope>('all')
  const [exported, setExported] = useState(false)

  const scopedEquip = useMemo(() => {
    if (scope === 'heavy') return equipment.filter((e) => e.category !== 'Small Tools')
    if (scope === 'tools') return equipment.filter((e) => e.category === 'Small Tools')
    return equipment
  }, [equipment, scope])

  const activeBookings = bookings.filter(
    (b) => b.status === 'Confirmed' || b.status === 'In Progress' || b.status === 'Pending'
  ).length
  const availableCount = scopedEquip.filter((e) => e.status === 'Available').length
  const bookedCount = scopedEquip.filter((e) => e.status === 'Booked').length
  const maintCount = scopedEquip.filter((e) => e.status === 'In Maintenance').length

  const pendingDues = invoices.reduce((s, i) => s + Math.max(0, i.total - i.paidAmount), 0)
  const avgUtil =
    scopedEquip.length > 0
      ? Math.round(scopedEquip.reduce((s, e) => s + e.utilizationPct, 0) / scopedEquip.length)
      : 0

  const revCur = REV_2026[scope]
  const revPrev = REV_2025[scope]
  const decRev = revCur[11] ?? 0
  const novRev = revCur[10] ?? 1
  const score = scope === 'all' ? 86 : scope === 'heavy' ? 89 : 78
  const scoreD = scope === 'all' ? 4 : scope === 'heavy' ? 6 : -1

  function handleExport() {
    const csvRows = [
      ['Dharti Agri Rentals (KrishiFleet OS)', `Demo Export (${scope})`],
      [],
      ['Metric', 'Value'],
      ['Farmers', farmers.length],
      ['Equipment units', scopedEquip.length],
      ['Active bookings', activeBookings],
      ['December revenue (INR)', decRev],
      ['Pending dues (INR)', pendingDues],
      ['Avg utilization (%)', avgUtil],
    ]
    const csv = csvRows.map((r) => r.join(',')).join('\n')
    try {
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `krishifleet-demo-${scope}-2026.csv`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      /* ignore blocked downloads */
    }
    setExported(true)
    setTimeout(() => setExported(false), 1600)
    showToast(`Exported krishifleet-demo-${scope}-2026.csv`)
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Top Action Strip */}
      <motion.div
        className="flex flex-wrap items-center justify-between gap-2.5"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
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
          December 2026 · Sample data preview
        </p>

        <div className="flex gap-2">
          <button
            type="button"
            className="cb-btn"
            onClick={() => router.push('/demo/bookings')}
          >
            <CalendarCheck size={15} />
            Open Bookings
          </button>
          <button type="button" className="cb-btn cb-btn-ink" onClick={handleExport}>
            {exported ? <Check size={15} /> : <Download size={15} />}
            Export
          </button>
        </div>
      </motion.div>

      {/* Main Bento Grid */}
      <div className="grid grid-cols-12 gap-4 max-sm:gap-3">
        {/* 4 Solid Corbel KPI Tiles */}
        <section aria-label="Key figures" className="col-span-12 grid grid-cols-2 gap-4 max-sm:gap-2.5 lg:grid-cols-4">
          <KpiTile
            i={0}
            tone="sky"
            label="Active Bookings"
            tip="Confirmed, pending, and in-progress rentals in demo data."
            value={activeBookings}
            format={(n) => String(Math.round(n))}
            delta={0.142}
            more="Manage bookings"
            onMore={() => router.push('/demo/bookings')}
          >
            <MiniBars values={[24, 31, Math.max(12, activeBookings * 8)]} />
          </KpiTile>

          <KpiTile
            i={1}
            tone="mint"
            label="Monthly Revenue"
            tip="GST-free agricultural rental revenue (December sample series)."
            value={decRev}
            format={inr}
            delta={(decRev - novRev) / novRev}
            more="View billing & dues"
            onMore={() => router.push('/demo/billing')}
          >
            <Spark values={revCur.slice(-8)} />
          </KpiTile>

          <KpiTile
            i={2}
            tone="lemon"
            label="Fleet Utilization"
            tip="Average machine utilization across the selected fleet scope."
            value={avgUtil}
            format={(n) => `${Math.round(n)}%`}
            delta={0.064}
            more="Inspect equipment"
            onMore={() => router.push('/demo/equipment')}
          >
            <MiniRing share={avgUtil / 100} />
          </KpiTile>

          <KpiTile
            i={3}
            tone="coral"
            label="Pending Dues"
            tip="Outstanding unpaid and partial invoice balances (sample)."
            value={pendingDues}
            format={inr}
            delta={-0.028}
            more="Record payments"
            onMore={() => router.push('/demo/billing')}
          >
            <Equaliser values={[0.42, 0.56, 0.48, 0.72, 0.61, 0.78, 0.55, 0.64]} />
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
              <InfoDot text="Composite score out of 100 from utilization, on-time dispatches, and maintenance health." />
            </h2>
          </header>
          <Gauge score={score} scoreD={scoreD} />
          <div className="mt-4 grid gap-1">
            <h3 className="text-sm font-semibold">
              {scope === 'tools' ? 'Small tools steady' : 'Ahead of seasonal plan'}
            </h3>
            <p className="cb-muted text-[12.5px]">
              {maintCount === 0
                ? 'All machines in this view are operational with zero active breakdowns.'
                : `${maintCount} unit currently in maintenance. ${availableCount} unit${availableCount === 1 ? '' : 's'} ready for dispatch.`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => router.push('/demo/maintenance')}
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
            bookingsByMonth={BOOKINGS_BY_MONTH}
          />
        </Land>

        {/* Bottom Left 7-col Glass Heatmap */}
        <Land
          i={3}
          className="cb-pane col-span-12 p-5 max-sm:p-4 lg:col-span-7"
          label="Field demand by time"
        >
          <FieldDemandHeatmap matrix={DEMAND_MATRIX[scope]} />
        </Land>

        {/* Bottom Right 5-col Glass Equipment Donut */}
        <Land
          i={4}
          className="cb-pane col-span-12 p-5 max-sm:p-4 lg:col-span-5"
          label="Equipment status"
        >
          <StatusDonut
            title="Equipment status"
            total={scopedEquip.length}
            parts={[
              { label: 'Available', value: availableCount },
              { label: 'Booked', value: bookedCount },
              { label: 'In Maintenance', value: maintCount },
            ]}
          />
        </Land>
      </div>
    </div>
  )
}
