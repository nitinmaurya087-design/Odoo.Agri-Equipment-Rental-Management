'use client'

import { useEffect, useState } from 'react'
import { Plus, Printer } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Booking, Farmer, Equipment } from '@/types/database'
import { formatINR, formatIndianDateTime } from '@/lib/utils'
import { PageHeader, StatusBadge, Modal, EmptyState } from '@/components/ui/DataUI'

export default function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [farmers, setFarmers] = useState<Farmer[]>([])
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [receiptBooking, setReceiptBooking] = useState<Booking | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    farmer_id: '',
    equipment_id: '',
    start_datetime: '',
    end_datetime: '',
    area_to_cover: '0',
    rental_charge: '0',
    discount: '0',
    additional_charges: '0',
    advance_paid: '0',
    notes: '',
  })

  async function loadData() {
    setLoading(true)
    const supabase = createClient()
    const [bRes, fRes, eRes] = await Promise.all([
      supabase
        .from('bookings')
        .select('*, farmer:farmers(full_name, mobile), equipment:equipment(name, equipment_code)')
        .order('created_at', { ascending: false }),
      supabase.from('farmers').select('id, full_name').eq('is_archived', false),
      supabase.from('equipment').select('id, name, hourly_rate, status').eq('is_archived', false),
    ])
    setBookings((bRes.data as Booking[]) || [])
    setFarmers((fRes.data as Farmer[]) || [])
    setEquipment((eRes.data as Equipment[]) || [])
    setLoading(false)
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        area_to_cover: Number(form.area_to_cover),
        rental_charge: Number(form.rental_charge),
        discount: Number(form.discount),
        additional_charges: Number(form.additional_charges),
        advance_paid: Number(form.advance_paid),
      }),
    })
    const json = await res.json()
    setSaving(false)
    if (!res.ok) {
      setError(json.error || 'Failed to create booking')
      return
    }
    setModalOpen(false)
    loadData()
  }

  async function updateStatus(id: string, status: string) {
    const supabase = createClient()
    await supabase.from('bookings').update({ status }).eq('id', id)
    loadData()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bookings"
        description="Manage machinery rental bookings, approvals, and receipts"
        actions={
          <button
            onClick={() => {
              setError(null)
              setModalOpen(true)
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950"
          >
            <Plus className="h-4 w-4" />
            New Booking
          </button>
        }
      />

      {loading ? (
        <div className="glass-card rounded-2xl p-8 text-center text-xs text-slate-400">
          Loading bookings...
        </div>
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No bookings yet"
          description="Create your first equipment rental booking for a registered farmer."
        />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="p-4 font-medium">Code</th>
                <th className="p-4 font-medium">Farmer</th>
                <th className="p-4 font-medium">Equipment</th>
                <th className="p-4 font-medium">Schedule</th>
                <th className="p-4 font-medium">Total</th>
                <th className="p-4 font-medium">Balance</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {bookings.map((b) => (
                <tr key={b.id} className="hover:bg-white/5">
                  <td className="p-4 font-mono text-emerald-300">{b.booking_code}</td>
                  <td className="p-4 text-white">{b.farmer?.full_name || '—'}</td>
                  <td className="p-4 text-slate-300">{b.equipment?.name || '—'}</td>
                  <td className="p-4 text-slate-400">{formatIndianDateTime(b.start_datetime)}</td>
                  <td className="p-4 font-medium text-white">{formatINR(b.total_amount)}</td>
                  <td className="p-4 text-amber-300">{formatINR(b.balance_amount)}</td>
                  <td className="p-4">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="p-4 text-right space-x-1.5">
                    {b.status === 'pending' && (
                      <button
                        onClick={() => updateStatus(b.id, 'approved')}
                        className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/25"
                      >
                        Approve
                      </button>
                    )}
                    {b.status === 'approved' && (
                      <button
                        onClick={() => updateStatus(b.id, 'completed')}
                        className="rounded-lg bg-cyan-500/15 px-2.5 py-1 text-[11px] font-medium text-cyan-300 hover:bg-cyan-500/25"
                      >
                        Complete
                      </button>
                    )}
                    <button
                      onClick={() => setReceiptBooking(b)}
                      className="rounded-lg bg-white/5 p-1.5 text-slate-300 hover:bg-white/10"
                      aria-label="Print receipt"
                    >
                      <Printer className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Rental Booking">
        <form onSubmit={handleCreate} className="space-y-3">
          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              required
              value={form.farmer_id}
              onChange={(e) => setForm({ ...form, farmer_id: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
            >
              <option value="">Select Farmer *</option>
              {farmers.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.full_name}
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
                  {eq.name} ({eq.status})
                </option>
              ))}
            </select>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Start Date & Time *</label>
              <input
                type="datetime-local"
                required
                value={form.start_datetime}
                onChange={(e) => setForm({ ...form, start_datetime: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">End Date & Time *</label>
              <input
                type="datetime-local"
                required
                value={form.end_datetime}
                onChange={(e) => setForm({ ...form, end_datetime: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Rental Charge (₹) *</label>
              <input
                type="number"
                min="0"
                required
                value={form.rental_charge}
                onChange={(e) => setForm({ ...form, rental_charge: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Advance Paid (₹)</label>
              <input
                type="number"
                min="0"
                value={form.advance_paid}
                onChange={(e) => setForm({ ...form, advance_paid: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950"
          >
            {saving ? 'Validating & Creating...' : 'Create Booking'}
          </button>
        </form>
      </Modal>

      <Modal
        open={!!receiptBooking}
        onClose={() => setReceiptBooking(null)}
        title={`Booking Receipt — ${receiptBooking?.booking_code || ''}`}
      >
        {receiptBooking && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-400">Farmer:</span>
                <span className="font-semibold text-white">{receiptBooking.farmer?.full_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Equipment:</span>
                <span className="text-white">{receiptBooking.equipment?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Start:</span>
                <span className="text-white">{formatIndianDateTime(receiptBooking.start_datetime)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Total Amount:</span>
                <span className="font-bold text-emerald-400">{formatINR(receiptBooking.total_amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Advance Paid:</span>
                <span className="text-white">{formatINR(receiptBooking.advance_paid)}</span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-2">
                <span className="text-slate-400">Balance Due:</span>
                <span className="font-bold text-amber-300">{formatINR(receiptBooking.balance_amount)}</span>
              </div>
            </div>
            <button
              onClick={() => window.print()}
              className="w-full rounded-xl bg-white/10 py-2 text-xs font-semibold text-white hover:bg-white/15"
            >
              Print Receipt
            </button>
          </div>
        )}
      </Modal>
    </div>
  )
}
