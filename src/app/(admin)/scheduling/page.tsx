'use client'

import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { BookingAllocation, Booking, Equipment, Operator } from '@/types/database'
import { formatIndianDateTime } from '@/lib/utils'
import { PageHeader, StatusBadge, Modal, EmptyState } from '@/components/ui/DataUI'

export default function SchedulingPage() {
  const [allocations, setAllocations] = useState<BookingAllocation[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [operators, setOperators] = useState<Operator[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    booking_id: '',
    equipment_id: '',
    operator_id: '',
    start_datetime: '',
    end_datetime: '',
    notes: '',
  })

  async function loadData() {
    setLoading(true)
    const supabase = createClient()
    const [aRes, bRes, eRes, oRes] = await Promise.all([
      supabase
        .from('booking_allocations')
        .select('*, booking:bookings(booking_code), equipment:equipment(name), operator:operators(full_name)')
        .order('start_datetime', { ascending: true }),
      supabase.from('bookings').select('id, booking_code, equipment_id, start_datetime, end_datetime').in('status', ['approved', 'pending']),
      supabase.from('equipment').select('id, name').eq('is_archived', false),
      supabase.from('operators').select('id, full_name').eq('is_archived', false),
    ])
    setAllocations((aRes.data as BookingAllocation[]) || [])
    setBookings((bRes.data as Booking[]) || [])
    setEquipment((eRes.data as Equipment[]) || [])
    setOperators((oRes.data as Operator[]) || [])
    setLoading(false)
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleAllocate(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    const res = await fetch('/api/allocations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        operator_id: form.operator_id || null,
      }),
    })
    const json = await res.json()
    setSaving(false)
    if (!res.ok) {
      setError(json.error || 'Allocation conflict detected')
      return
    }
    setModalOpen(false)
    loadData()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Scheduling & Allocation"
        description="Assign equipment and operators to bookings with automatic conflict detection"
        actions={
          <button
            onClick={() => {
              setError(null)
              setModalOpen(true)
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950"
          >
            <Plus className="h-4 w-4" />
            Assign Schedule
          </button>
        }
      />

      {loading ? (
        <div className="glass-card rounded-2xl p-8 text-center text-xs text-slate-400">
          Loading schedule...
        </div>
      ) : allocations.length === 0 ? (
        <EmptyState
          title="No allocations scheduled"
          description="Assign equipment and operators to approved bookings to build your operational calendar."
        />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="p-4 font-medium">Booking</th>
                <th className="p-4 font-medium">Equipment</th>
                <th className="p-4 font-medium">Operator</th>
                <th className="p-4 font-medium">Start</th>
                <th className="p-4 font-medium">End</th>
                <th className="p-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {allocations.map((a) => (
                <tr key={a.id} className="hover:bg-white/5">
                  <td className="p-4 font-mono text-emerald-300">{a.booking?.booking_code || '—'}</td>
                  <td className="p-4 text-white">{a.equipment?.name || '—'}</td>
                  <td className="p-4 text-slate-300">{a.operator?.full_name || 'Unassigned'}</td>
                  <td className="p-4 text-slate-400">{formatIndianDateTime(a.start_datetime)}</td>
                  <td className="p-4 text-slate-400">{formatIndianDateTime(a.end_datetime)}</td>
                  <td className="p-4">
                    <StatusBadge status={a.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Assign Equipment & Operator">
        <form onSubmit={handleAllocate} className="space-y-3">
          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
              {error}
            </div>
          )}
          <select
            required
            value={form.booking_id}
            onChange={(e) => {
              const b = bookings.find((x) => x.id === e.target.value)
              setForm({
                ...form,
                booking_id: e.target.value,
                equipment_id: b?.equipment_id || form.equipment_id,
              })
            }}
            className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
          >
            <option value="">Select Booking *</option>
            {bookings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.booking_code}
              </option>
            ))}
          </select>
          <select
            required
            value={form.equipment_id}
            onChange={(e) => setForm({ ...form, equipment_id: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
          >
            <option value="">Select Equipment *</option>
            {equipment.map((eq) => (
              <option key={eq.id} value={eq.id}>
                {eq.name}
              </option>
            ))}
          </select>
          <select
            value={form.operator_id}
            onChange={(e) => setForm({ ...form, operator_id: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
          >
            <option value="">Select Operator (Optional)</option>
            {operators.map((op) => (
              <option key={op.id} value={op.id}>
                {op.full_name}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="datetime-local"
              required
              value={form.start_datetime}
              onChange={(e) => setForm({ ...form, start_datetime: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <input
              type="datetime-local"
              required
              value={form.end_datetime}
              onChange={(e) => setForm({ ...form, end_datetime: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950"
          >
            {saving ? 'Checking Conflicts...' : 'Confirm Allocation'}
          </button>
        </form>
      </Modal>
    </div>
  )
}
