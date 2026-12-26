'use client'

import { useEffect, useState } from 'react'
import { Printer, Download } from 'lucide-react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts'
import { createClient } from '@/lib/supabase/client'
import { formatINR } from '@/lib/utils'
import { PageHeader, StatCard, StatusBadge } from '@/components/ui/DataUI'

interface MachineFinancial {
  id: string
  name: string
  revenue: number
  fuelCost: number
  maintenanceCost: number
  netContribution: number
  operatingHours: number
  bookingCount: number
}

export default function ReportsPage() {
  const [summary, setSummary] = useState({
    grossRevenue: 0,
    collected: 0,
    outstanding: 0,
    fuelSpend: 0,
    maintenanceSpend: 0,
    operatorPayouts: 0,
  })
  const [machineStats, setMachineStats] = useState<MachineFinancial[]>([])
  const [statusChart, setStatusChart] = useState<{ status: string; count: number }[]>([])
  const [strawReaperList, setStrawReaperList] = useState<Array<{
    id: string
    farmerName: string
    equipmentName: string
    date: string
    status: string
  }>>([])

  useEffect(() => {
    async function loadReports() {
      const supabase = createClient()
      const [eqRes, bRes, invRes, payRes, fuelRes, mRes, jRes, opPayRes] = await Promise.all([
        supabase.from('equipment').select('id, name, category').eq('is_archived', false),
        supabase.from('bookings').select('id, equipment_id, status, total_amount, start_datetime, farmer:farmers(full_name), equipment:equipment(name, category)'),
        supabase.from('invoices').select('total_amount, paid_amount, balance_amount').neq('status', 'void'),
        supabase.from('payments').select('amount').eq('is_reversed', false),
        supabase.from('fuel_entries').select('equipment_id, total_cost').eq('is_archived', false),
        supabase.from('maintenance_records').select('equipment_id, total_cost'),
        supabase.from('jobs').select('equipment_id, operating_hours, status'),
        supabase.from('operator_payouts').select('paid_amount'),
      ])

      const equipment = eqRes.data || []
      const bookings = (bRes.data || []) as unknown as Array<{
        id: string
        equipment_id: string
        status: string
        total_amount: number
        start_datetime: string
        farmer?: { full_name: string } | null
        equipment?: { name: string; category?: string } | null
      }>
      const invoices = invRes.data || []
      const payments = payRes.data || []
      const fuel = fuelRes.data || []
      const maintenance = mRes.data || []
      const jobs = jRes.data || []
      const opPayouts = opPayRes.data || []

      const grossRevenue = invoices.reduce((s, i) => s + Number(i.total_amount || 0), 0)
      const collected = payments.reduce((s, p) => s + Number(p.amount || 0), 0)
      const outstanding = invoices.reduce((s, i) => s + Number(i.balance_amount || 0), 0)
      const fuelSpend = fuel.reduce((s, f) => s + Number(f.total_cost || 0), 0)
      const maintenanceSpend = maintenance.reduce((s, m) => s + Number(m.total_cost || 0), 0)
      const operatorPayouts = opPayouts.reduce((s, o) => s + Number(o.paid_amount || 0), 0)

      setSummary({ grossRevenue, collected, outstanding, fuelSpend, maintenanceSpend, operatorPayouts })

      // Status distribution
      const counts: Record<string, number> = {}
      bookings.forEach((b) => {
        counts[b.status] = (counts[b.status] || 0) + 1
      })
      setStatusChart(Object.entries(counts).map(([status, count]) => ({ status, count })))

      // Machine-wise Income vs Running Cost
      const stats: MachineFinancial[] = equipment.map((eq) => {
        const rev = bookings
          .filter((b) => b.equipment_id === eq.id && !['cancelled', 'rejected'].includes(b.status))
          .reduce((s, b) => s + Number(b.total_amount || 0), 0)
        const fCost = fuel
          .filter((f) => f.equipment_id === eq.id)
          .reduce((s, f) => s + Number(f.total_cost || 0), 0)
        const mCost = maintenance
          .filter((m) => m.equipment_id === eq.id)
          .reduce((s, m) => s + Number(m.total_cost || 0), 0)
        const hrs = jobs
          .filter((j) => j.equipment_id === eq.id && j.status === 'completed')
          .reduce((s, j) => s + Number(j.operating_hours || 0), 0)
        const bCount = bookings.filter((b) => b.equipment_id === eq.id).length
        return {
          id: eq.id,
          name: eq.name,
          revenue: rev,
          fuelCost: fCost,
          maintenanceCost: mCost,
          netContribution: rev - fCost - mCost,
          operatingHours: hrs,
          bookingCount: bCount,
        }
      })
      setMachineStats(stats)

      // Straw Reaper follow-up identification from existing equipment/bookings
      const srBookings = bookings
        .filter((b) => (b.equipment?.name || '').toLowerCase().includes('straw') || (b.equipment?.name || '').toLowerCase().includes('reaper'))
        .map((b) => ({
          id: b.id,
          farmerName: b.farmer?.full_name || '—',
          equipmentName: b.equipment?.name || 'Straw Reaper',
          date: b.start_datetime,
          status: b.status,
        }))
      setStrawReaperList(srBookings)
    }
    loadReports()
  }, [])

  function exportCSV() {
    const header = 'Machine,Revenue,FuelCost,MaintenanceCost,NetContribution,OperatingHours,Bookings\n'
    const rows = machineStats
      .map((m) => `${m.name},${m.revenue},${m.fuelCost},${m.maintenanceCost},${m.netContribution},${m.operatingHours},${m.bookingCount}`)
      .join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'krishifleet-machine-report.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Business Analytics"
        description="Unified financial, utilization, fuel, maintenance, and Straw Reaper follow-up analytics across all 17 modules"
        actions={
          <>
            <button
              onClick={exportCSV}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
            >
              <Download className="h-4 w-4 text-emerald-400" />
              Export CSV
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
            >
              <Printer className="h-4 w-4" />
              Print Report
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Billed Invoice Revenue" value={formatINR(summary.grossRevenue)} accent="emerald" />
        <StatCard label="Cash & UPI Collected" value={formatINR(summary.collected)} accent="cyan" />
        <StatCard label="Outstanding Dues" value={formatINR(summary.outstanding)} accent="amber" />
        <StatCard label="Fuel / Diesel Expense" value={formatINR(summary.fuelSpend)} accent="rose" />
        <StatCard label="Maintenance Spend" value={formatINR(summary.maintenanceSpend)} accent="rose" />
        <StatCard label="Operator Payouts Paid" value={formatINR(summary.operatorPayouts)} accent="cyan" />
      </div>

      {/* Machine-wise Profitability */}
      <div className="glass-card rounded-2xl p-5 overflow-x-auto">
        <h2 className="text-sm font-semibold text-white mb-4">Income vs Running Cost per Machine</h2>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/10 text-slate-400">
              <th className="pb-2.5 font-medium">Machine</th>
              <th className="pb-2.5 font-medium">Gross Revenue</th>
              <th className="pb-2.5 font-medium">Fuel Cost</th>
              <th className="pb-2.5 font-medium">Maint. Cost</th>
              <th className="pb-2.5 font-medium">Net Contribution</th>
              <th className="pb-2.5 font-medium">Operating Hrs</th>
              <th className="pb-2.5 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {machineStats.map((m) => (
              <tr key={m.id}>
                <td className="py-3 font-medium text-white">{m.name}</td>
                <td className="py-3 text-emerald-300">{formatINR(m.revenue)}</td>
                <td className="py-3 text-rose-300">{formatINR(m.fuelCost)}</td>
                <td className="py-3 text-amber-300">{formatINR(m.maintenanceCost)}</td>
                <td className="py-3 font-bold text-white">{formatINR(m.netContribution)}</td>
                <td className="py-3 text-slate-300">{m.operatingHours} hrs</td>
                <td className="py-3">
                  <StatusBadge status={m.bookingCount === 0 ? 'idle' : 'active'} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="glass-card rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-white mb-4">Bookings by Status</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusChart}>
                <XAxis dataKey="status" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#10b981" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 overflow-x-auto">
          <h2 className="text-sm font-semibold text-white mb-2">Straw Reaper Follow-up Bookings</h2>
          <p className="text-xs text-slate-400 mb-4">
            Automatically identified from existing Straw Reaper booking history
          </p>
          {strawReaperList.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">
              No Straw Reaper bookings found yet.
            </p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="pb-2 font-medium">Farmer</th>
                  <th className="pb-2 font-medium">Machine</th>
                  <th className="pb-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {strawReaperList.map((sr) => (
                  <tr key={sr.id}>
                    <td className="py-2.5 text-white">{sr.farmerName}</td>
                    <td className="py-2.5 text-slate-300">{sr.equipmentName}</td>
                    <td className="py-2.5">
                      <StatusBadge status={sr.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
