'use client'

import { useEffect, useState } from 'react'
import { Printer } from 'lucide-react'
import { formatINR } from '@/lib/utils'
import { PageHeader, StatCard } from '@/components/ui/DataUI'

export default function ReportsPage() {
  const [data, setData] = useState({ grossRevenue: 0, collectedCash: 0, outstandingDues: 0, fuelExpense: 0, maintenanceExpense: 0, operatorPayoutsPaid: 0, netOperatingContribution: 0 })

  useEffect(() => {
    const t = setTimeout(() => {
      fetch('/api/reports').then((r) => (r.ok ? r.json() : null)).then((j) => { if (j) setData(j) }).catch(() => {})
    }, 0)
    return () => clearTimeout(t)
  }, [])

  return (
    <div className="space-y-6">
      <PageHeader title="Reports & Analytics" description="Aggregated financial performance from Neon PostgreSQL" actions={<button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs text-white"><Printer className="h-4 w-4" />Print</button>} />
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
