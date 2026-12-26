'use client'

import { useState } from 'react'
import { Plus, Wrench, AlertTriangle, CheckCircle2 } from 'lucide-react'
import { useDemo } from '@/components/demo/DemoContext'
import type { DemoMaintenance } from '@/lib/demo-data'
import { formatINR } from '@/lib/utils'
import { PageHeader, StatusBadge, DemoModal, SampleNotice, KpiCard } from '@/components/demo/DemoUI'

export default function DemoMaintenancePage() {
  const { maintenance, equipment, addMaintenance, updateMaintenanceStatus } = useDemo()
  const [modalOpen, setModalOpen] = useState(false)

  const [form, setForm] = useState({
    equipmentId: equipment[0]?.id || '',
    type: 'Breakdown Repair' as DemoMaintenance['type'],
    reportedDate: '2026-12-26',
    nextServiceDate: '2027-02-01',
    cost: '2500',
    technician: 'In-House Workshop',
    summary: '',
  })

  const openTickets = maintenance.filter((m) => m.status !== 'Resolved').length
  const totalCost = maintenance.reduce((s, m) => s + m.cost, 0)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const eq = equipment.find((x) => x.id === form.equipmentId)
    if (!eq) return
    addMaintenance({
      equipmentId: eq.id,
      equipmentName: eq.name,
      type: form.type,
      reportedDate: form.reportedDate,
      nextServiceDate: form.nextServiceDate,
      cost: Number(form.cost) || 0,
      technician: form.technician.trim(),
      status: 'Open',
      summary: form.summary.trim(),
    })
    setModalOpen(false)
    setForm((prev) => ({ ...prev, summary: '' }))
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Maintenance & Breakdowns"
        subtitle="Record equipment breakdowns, scheduled servicing, repair costs, and next service dates."
        action={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Log Service / Breakdown
          </button>
        }
      />

      <SampleNotice />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard
          label="Open Tickets"
          value={openTickets}
          hint="Units currently paused for service"
          icon={<AlertTriangle className="h-5 w-5" />}
          tone={openTickets > 0 ? 'rose' : 'green'}
        />
        <KpiCard
          label="Resolved Services"
          value={maintenance.filter((m) => m.status === 'Resolved').length}
          hint="Completed maintenance logs"
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="green"
        />
        <KpiCard
          label="Recorded Maintenance Cost"
          value={formatINR(totalCost)}
          hint="Across sample tickets"
          icon={<Wrench className="h-5 w-5" />}
          tone="sky"
        />
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-900">Maintenance History</h2>
          <p className="text-xs text-slate-500">Resolving a ticket automatically returns the machine to Available.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Ticket</th>
                <th className="px-4 py-3">Equipment</th>
                <th className="px-4 py-3">Type / Summary</th>
                <th className="px-4 py-3">Next Service</th>
                <th className="px-4 py-3">Cost</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {maintenance.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-slate-900">{m.ticketNo}</p>
                    <p className="text-[11px] text-slate-400">{m.reportedDate}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-slate-800">{m.equipmentName}</p>
                    <p className="text-[11px] text-slate-400">{m.technician}</p>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600 max-w-xs">
                    <p className="font-medium text-slate-800">{m.type}</p>
                    <p className="text-[11px] text-slate-500">{m.summary}</p>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap text-slate-700">{m.nextServiceDate}</td>
                  <td className="px-4 py-3.5 font-semibold text-slate-900 whitespace-nowrap">{formatINR(m.cost)}</td>
                  <td className="px-4 py-3.5"><StatusBadge status={m.status} /></td>
                  <td className="px-5 py-3.5 text-right">
                    <select
                      value={m.status}
                      onChange={(e) => updateMaintenanceStatus(m.id, e.target.value as DemoMaintenance['status'])}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 focus:border-emerald-500 focus:outline-none"
                    >
                      <option value="Open">Open</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <DemoModal
        open={modalOpen}
        title="Log Maintenance / Breakdown (Demo)"
        subtitle="Open or In Progress tickets automatically mark equipment In Maintenance."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Equipment *</label>
            <select
              value={form.equipmentId}
              onChange={(e) => setForm({ ...form, equipmentId: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
            >
              {equipment.map((e) => (
                <option key={e.id} value={e.id}>{e.name} ({e.status})</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as DemoMaintenance['type'] })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              >
                <option value="Breakdown Repair">Breakdown Repair</option>
                <option value="Scheduled Service">Scheduled Service</option>
                <option value="Inspection">Inspection</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Est. Cost (₹)</label>
              <input
                type="number"
                min="0"
                value={form.cost}
                onChange={(e) => setForm({ ...form, cost: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Reported Date</label>
              <input
                type="date"
                value={form.reportedDate}
                onChange={(e) => setForm({ ...form, reportedDate: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Next Service Date</label>
              <input
                type="date"
                value={form.nextServiceDate}
                onChange={(e) => setForm({ ...form, nextServiceDate: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Workshop / Technician</label>
            <input
              value={form.technician}
              onChange={(e) => setForm({ ...form, technician: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Issue / Work Summary *</label>
            <textarea
              required
              rows={2}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              placeholder="Describe the repair or routine servicing..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600">Cancel</button>
            <button type="submit" className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white">Log Ticket</button>
          </div>
        </form>
      </DemoModal>
    </div>
  )
}
