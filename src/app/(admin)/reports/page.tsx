'use client'

import { useEffect, useState } from 'react'
import { Download, Printer } from 'lucide-react'
import { formatINR } from '@/lib/utils'
import { PageHeader, StatCard } from '@/components/ui/DataUI'

function escapeCsvCell(value: string | number): string {
  const raw = String(value)
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw
  return `"${neutralized.replace(/"/g, '""')}"`
}

export default function ReportsPage() {
  const [data, setData] = useState({
    grossRevenue: 0,
    collectedCash: 0,
    outstandingDues: 0,
    fuelExpense: 0,
    maintenanceExpense: 0,
    operatorPayoutsPaid: 0,
    netOperatingContribution: 0,
  })

  useEffect(() => {
    const t = setTimeout(() => {
      fetch('/api/reports', { credentials: 'same-origin', cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => { if (j) setData(j) })
        .catch(() => {})
    }, 0)
    return () => clearTimeout(t)
  }, [])

  function handleExportCsv() {
    const rows: Array<[string, number]> = [
      ['Billed Revenue (INR)', data.grossRevenue],
      ['Cash & UPI Collected (INR)', data.collectedCash],
      ['Outstanding Dues (INR)', data.outstandingDues],
      ['Fuel Expense (INR)', data.fuelExpense],
      ['Maintenance Spend (INR)', data.maintenanceExpense],
      ['Operator Payouts Paid (INR)', data.operatorPayoutsPaid],
      ['Net Operating Contribution (INR)', data.netOperatingContribution],
    ]
    const csv = [
      ['Metric', 'Amount'].map(escapeCsvCell).join(','),
      ...rows.map((r) => r.map(escapeCsvCell).join(',')),
    ].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'krishifleet-financial-report.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        description="Live financial performance, collections, expenses, and operating contribution"
        actions={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
            >
              <Download className="h-4 w-4" /> Export CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs text-white hover:bg-white/10"
            >
              <Printer className="h-4 w-4" /> Print
            </button>
          </div>
        }
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Billed Revenue" value={formatINR(data.grossRevenue)} accent="emerald" />
        <StatCard label="Cash & UPI Collected" value={formatINR(data.collectedCash)} accent="cyan" />
        <StatCard label="Outstanding Dues" value={formatINR(data.outstandingDues)} accent="amber" />
        <StatCard label="Net Contribution" value={formatINR(data.netOperatingContribution)} accent="emerald" />
        <StatCard label="Fuel Expense" value={formatINR(data.fuelExpense)} accent="rose" />
        <StatCard label="Maintenance Spend" value={formatINR(data.maintenanceExpense)} accent="rose" />
        <StatCard label="Operator Payouts" value={formatINR(data.operatorPayoutsPaid)} accent="cyan" />
      </div>
    </div>
  )
}
