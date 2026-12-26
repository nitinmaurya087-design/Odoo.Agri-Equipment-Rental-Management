'use client'

import { useState } from 'react'
import { Plus, Wrench, AlertTriangle, CheckCircle2, Pencil, Trash2, AlertCircle, Lock } from 'lucide-react'
import { useDemo } from '@/components/demo/DemoContext'
import type { DemoMaintenance } from '@/lib/demo-data'
import { formatINR } from '@/lib/utils'
import { PageHeader, StatusBadge, DemoModal, SampleNotice, KpiCard } from '@/components/demo/DemoUI'

export default function DemoMaintenancePage() {
  const { maintenance, equipment, addMaintenance, updateMaintenance, updateMaintenanceStatus, deleteMaintenance } = useDemo()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<DemoMaintenance | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const [form, setForm] = useState({
    equipmentId: equipment[0]?.id || '',
    type: 'Breakdown Repair' as DemoMaintenance['type'],
    reportedDate: '2026-12-26',
    nextServiceDate: '2027-02-01',
    cost: '2500',
    technician: 'In-House Workshop',
    status: 'Open' as DemoMaintenance['status'],
    summary: '',
  })

  const openTicketsList = maintenance.filter((m) => m.status !== 'Resolved')
  const openTickets = openTicketsList.length
  const uniqueUnitsPaused = new Set(openTicketsList.map((m) => m.equipmentId)).size
  const totalCost = maintenance.reduce((s, m) => s + m.cost, 0)

  function openCreate() {
    setEditing(null)
    setFormError(null)
    const firstAvailable = equipment.find((e) => !maintenance.some((m) => m.equipmentId === e.id && m.status !== 'Resolved'))
    setForm({
      equipmentId: firstAvailable?.id || equipment[0]?.id || '',
      type: 'Breakdown Repair',
      reportedDate: '2026-12-26',
      nextServiceDate: '2027-02-01',
      cost: '2500',
      technician: 'In-House Workshop',
      status: 'Open',
      summary: '',
    })
    setModalOpen(true)
  }

  function openEdit(ticket: DemoMaintenance) {
    setEditing(ticket)
    setFormError(null)
    setForm({
      equipmentId: ticket.equipmentId,
      type: ticket.type,
      reportedDate: ticket.reportedDate,
      nextServiceDate: ticket.nextServiceDate,
      cost: String(ticket.cost),
      technician: ticket.technician,
      status: ticket.status,
      summary: ticket.summary,
    })
    setModalOpen(true)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFormError(null)

    const eq = equipment.find((x) => x.id === form.equipmentId)
    if (!eq) {
      setFormError('Please select a valid equipment item.')
      return
    }
    const costNum = Number(form.cost)
    if (form.cost.trim() === '' || !Number.isFinite(costNum) || costNum < 0) {
      setFormError('Please enter a valid cost (₹0 or greater).')
      return
    }
    if (!form.reportedDate || !form.nextServiceDate) {
      setFormError('Both reported date and next service date are required.')
      return
    }
    if (form.nextServiceDate < form.reportedDate) {
      setFormError('Next service date cannot be earlier than the reported date.')
      return
    }
    if (!form.summary.trim()) {
      setFormError('Issue / Work Summary is required.')
      return
    }

    if (editing) {
      const res = updateMaintenance(editing.id, {
        type: form.type,
        reportedDate: form.reportedDate,
        nextServiceDate: form.nextServiceDate,
        cost: costNum,
        technician: form.technician.trim() || 'In-House Workshop',
        status: form.status,
        summary: form.summary.trim(),
      })
      if (!res.ok) {
        setFormError(res.error || 'Could not update maintenance ticket.')
        return
      }
      setModalOpen(false)
      return
    }

    const res = addMaintenance({
      equipmentId: eq.id,
      equipmentName: eq.name,
      type: form.type,
      reportedDate: form.reportedDate,
      nextServiceDate: form.nextServiceDate,
      cost: costNum,
      technician: form.technician.trim() || 'In-House Workshop',
      status: 'Open',
      summary: form.summary.trim(),
    })
    if (!res.ok) {
      setFormError(res.error || 'Could not create maintenance ticket.')
      return
    }
    setModalOpen(false)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Maintenance & Breakdowns"
        subtitle="Record equipment breakdowns, scheduled servicing, repair costs, and next service dates."
        action={
          <button
            type="button"
            onClick={openCreate}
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
          hint={`${uniqueUnitsPaused} unique unit${uniqueUnitsPaused === 1 ? '' : 's'} paused for service`}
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
          <p className="text-xs text-slate-500">
            Resolving a ticket automatically returns the machine to Available when no other open tickets remain.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3 whitespace-nowrap">Ticket</th>
                <th className="px-4 py-3">Equipment</th>
                <th className="px-4 py-3">Type / Summary</th>
                <th className="px-4 py-3 whitespace-nowrap">Next Service</th>
                <th className="px-4 py-3 whitespace-nowrap">Cost</th>
                <th className="px-4 py-3 whitespace-nowrap">Status</th>
                <th className="px-5 py-3 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {maintenance.map((m) => {
                const isResolved = m.status === 'Resolved'
                return (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 whitespace-nowrap">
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
                    <td className="px-4 py-3.5 whitespace-nowrap"><StatusBadge status={m.status} /></td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        {isResolved ? (
                          <span
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700"
                            title="Resolved tickets are locked to prevent duplicate resolution"
                          >
                            <Lock className="h-3 w-3" />
                            Locked
                          </span>
                        ) : (
                          <>
                            <select
                              aria-label={`Status for ${m.ticketNo}`}
                              value={m.status}
                              onChange={(e) => updateMaintenanceStatus(m.id, e.target.value as DemoMaintenance['status'])}
                              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 focus:border-emerald-500 focus:outline-none"
                            >
                              <option value="Open">Open</option>
                              <option value="In Progress">In Progress</option>
                              <option value="Resolved">Resolved</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => openEdit(m)}
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-200"
                              title={`Edit ${m.ticketNo}`}
                              aria-label={`Edit ${m.ticketNo}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteMaintenance(m.id)}
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
                              title={`Delete ${m.ticketNo}`}
                              aria-label={`Delete ${m.ticketNo}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <DemoModal
        open={modalOpen}
        title={editing ? `Edit Ticket — ${editing.ticketNo} (Demo)` : 'Log Maintenance / Breakdown (Demo)'}
        subtitle={
          editing
            ? 'Update repair cost, next service date, workshop, or work summary.'
            : 'Open tickets automatically mark equipment In Maintenance and prevent duplicate open tickets.'
        }
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {formError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}
          <div>
            <label htmlFor="mnt-equipment" className="block text-xs font-medium text-slate-700 mb-1">
              Equipment *
            </label>
            <select
              id="mnt-equipment"
              required
              disabled={Boolean(editing)}
              value={form.equipmentId}
              onChange={(e) => setForm({ ...form, equipmentId: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs disabled:bg-slate-50 focus:border-emerald-500 focus:outline-none"
            >
              {equipment.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name} ({e.status})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="mnt-type" className="block text-xs font-medium text-slate-700 mb-1">
                Type
              </label>
              <select
                id="mnt-type"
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
              <label htmlFor="mnt-cost" className="block text-xs font-medium text-slate-700 mb-1">
                Est. Cost (₹) *
              </label>
              <input
                id="mnt-cost"
                type="number"
                required
                min="0"
                step="1"
                value={form.cost}
                onChange={(e) => setForm({ ...form, cost: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="mnt-reported" className="block text-xs font-medium text-slate-700 mb-1">
                Reported Date *
              </label>
              <input
                id="mnt-reported"
                type="date"
                required
                value={form.reportedDate}
                onChange={(e) => setForm({ ...form, reportedDate: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="mnt-next-service" className="block text-xs font-medium text-slate-700 mb-1">
                Next Service Date *
              </label>
              <input
                id="mnt-next-service"
                type="date"
                required
                value={form.nextServiceDate}
                onChange={(e) => setForm({ ...form, nextServiceDate: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label htmlFor="mnt-technician" className="block text-xs font-medium text-slate-700 mb-1">
              Workshop / Technician
            </label>
            <input
              id="mnt-technician"
              type="text"
              value={form.technician}
              onChange={(e) => setForm({ ...form, technician: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="mnt-summary" className="block text-xs font-medium text-slate-700 mb-1">
              Issue / Work Summary *
            </label>
            <textarea
              id="mnt-summary"
              required
              rows={2}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              placeholder="Describe the repair or routine servicing..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              {editing ? 'Save Changes' : 'Log Ticket'}
            </button>
          </div>
        </form>
      </DemoModal>
    </div>
  )
}
