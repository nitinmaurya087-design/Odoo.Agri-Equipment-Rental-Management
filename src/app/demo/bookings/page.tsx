'use client'

import { useState, useMemo } from 'react'
import { Plus, Search, AlertCircle } from 'lucide-react'
import { useDemo } from '@/components/demo/DemoContext'
import type { DemoBooking } from '@/lib/demo-data'
import { formatINR } from '@/lib/utils'
import { PageHeader, StatusBadge, DemoModal, SampleNotice, EmptyState } from '@/components/demo/DemoUI'

export default function DemoBookingsPage() {
  const { bookings, farmers, equipment, operators, addBooking, updateBookingStatus } = useDemo()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [modalOpen, setModalOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState({
    farmerId: farmers[0]?.id || '',
    equipmentId: equipment[2]?.id || equipment[0]?.id || '',
    operatorId: operators[2]?.id || '',
    startDate: '2026-12-29',
    duration: '4',
    fieldLocation: '',
    notes: '',
  })

  const selectedEquip = equipment.find((e) => e.id === form.equipmentId)
  const estimatedAmount = (Number(form.duration) || 0) * (selectedEquip?.rateAmount || 0)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return bookings.filter((b) => {
      const okStatus = statusFilter === 'All' || b.status === statusFilter
      const okQ =
        !q ||
        b.bookingNo.toLowerCase().includes(q) ||
        b.farmerName.toLowerCase().includes(q) ||
        b.equipmentName.toLowerCase().includes(q) ||
        b.village.toLowerCase().includes(q)
      return okStatus && okQ
    })
  }, [bookings, search, statusFilter])

  function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const farmer = farmers.find((f) => f.id === form.farmerId)
    const equip = equipment.find((eq) => eq.id === form.equipmentId)
    const operator = operators.find((op) => op.id === form.operatorId)
    if (!farmer || !equip) {
      setError('Please select both a farmer and equipment.')
      return
    }
    const result = addBooking({
      farmerId: farmer.id,
      farmerName: farmer.name,
      village: farmer.village,
      equipmentId: equip.id,
      equipmentName: equip.name,
      operatorId: operator?.id,
      operatorName: operator?.name,
      startDate: form.startDate,
      duration: Number(form.duration) || 1,
      unit: equip.rateUnit,
      amount: (Number(form.duration) || 1) * equip.rateAmount,
      status: 'Confirmed',
      paymentStatus: 'Unpaid',
      fieldLocation: form.fieldLocation.trim() || `${farmer.village} Main Plot`,
      notes: form.notes.trim() || undefined,
    })
    if (!result.ok) {
      setError(result.error || 'Could not create booking.')
      return
    }
    setModalOpen(false)
    setForm((prev) => ({ ...prev, fieldLocation: '', notes: '' }))
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bookings"
        subtitle="Create equipment reservations with automatic conflict and maintenance validation."
        action={
          <button
            type="button"
            onClick={() => {
              setError(null)
              setModalOpen(true)
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 transition"
          >
            <Plus className="h-4 w-4" />
            Create Booking
          </button>
        }
      />

      <SampleNotice />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search booking #, farmer, village, or equipment..."
            className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:outline-none"
        >
          <option value="All">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Confirmed">Confirmed</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState title="No bookings found" description="Create a sample booking or adjust your filters." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Booking</th>
                  <th className="px-4 py-3">Farmer & Village</th>
                  <th className="px-4 py-3">Equipment & Operator</th>
                  <th className="px-4 py-3">Date / Duration</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{b.bookingNo}</p>
                      <p className="text-[11px] text-slate-400">{b.fieldLocation}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-800">{b.farmerName}</p>
                      <p className="text-[11px] text-slate-400">{b.village}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-slate-800">{b.equipmentName}</p>
                      <p className="text-[11px] text-slate-400">{b.operatorName || 'No operator assigned'}</p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">
                      <p>{b.startDate}</p>
                      <p className="text-[11px] text-slate-400">{b.duration} {b.unit}(s)</p>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <p className="font-semibold text-slate-900">{formatINR(b.amount)}</p>
                      <p className="text-[11px] text-slate-500">{b.paymentStatus}</p>
                    </td>
                    <td className="px-4 py-3.5"><StatusBadge status={b.status} /></td>
                    <td className="px-5 py-3.5 text-right">
                      <select
                        value={b.status}
                        onChange={(e) => updateBookingStatus(b.id, e.target.value as DemoBooking['status'])}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 focus:border-emerald-500 focus:outline-none"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Confirmed">Confirmed</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DemoModal
        open={modalOpen}
        title="Create Booking (Demo)"
        subtitle="Try selecting a machine in maintenance or an already-booked date to see conflict validation."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleCreate} className="space-y-3.5">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Farmer *</label>
            <select
              required
              value={form.farmerId}
              onChange={(e) => setForm({ ...form, farmerId: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
            >
              {farmers.map((f) => (
                <option key={f.id} value={f.id}>{f.name} — {f.village}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Equipment *</label>
            <select
              required
              value={form.equipmentId}
              onChange={(e) => setForm({ ...form, equipmentId: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
            >
              {equipment.map((eq) => (
                <option key={eq.id} value={eq.id}>
                  {eq.name} ({formatINR(eq.rateAmount)}/{eq.rateUnit}) — {eq.status}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Start Date *</label>
              <input
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Duration ({selectedEquip?.rateUnit || 'hour'}s) *
              </label>
              <input
                type="number"
                required
                min="1"
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Assign Operator</label>
            <select
              value={form.operatorId}
              onChange={(e) => setForm({ ...form, operatorId: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
            >
              <option value="">Unassigned</option>
              {operators.map((op) => (
                <option key={op.id} value={op.id}>{op.name} ({op.status})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Field Location</label>
            <input
              value={form.fieldLocation}
              onChange={(e) => setForm({ ...form, fieldLocation: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              placeholder="e.g. East Canal Plot (3 Acres)"
            />
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 flex items-center justify-between text-xs">
            <span className="font-medium text-emerald-800">Estimated Rental (GST-Free)</span>
            <span className="text-base font-bold text-emerald-900">{formatINR(estimatedAmount)}</span>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Confirm Demo Booking
            </button>
          </div>
        </form>
      </DemoModal>
    </div>
  )
}
