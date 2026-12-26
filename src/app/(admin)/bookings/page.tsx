'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Plus, Search, UserPlus } from 'lucide-react'
import { Booking, Farmer, Equipment, Village } from '@/types/database'
import { formatINR, formatIndianDateTime } from '@/lib/utils'
import { FARMER_CATEGORIES, extractFarmerCategory } from '@/lib/farmer-categories'
import { PageHeader, StatusBadge, Modal, EmptyState } from '@/components/ui/DataUI'
import { QuickAddFarmerModal } from '@/components/crm/QuickAddFarmerModal'

export default function BookingsPage() {
  const [bookings, setBookings] = useState<Array<Booking & { farmer_name?: string; equipment_name?: string }>>([])
  const [farmers, setFarmers] = useState<Farmer[]>([])
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [villages, setVillages] = useState<Village[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [modalOpen, setModalOpen] = useState(false)
  const [quickFarmerOpen, setQuickFarmerOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    farmer_id: '',
    equipment_id: '',
    start_datetime: '',
    end_datetime: '',
    rental_charge: '1000',
    advance_paid: '0',
    notes: '',
  })

  async function loadData() {
    const [bR, fR, eR, vR] = await Promise.all([
      fetch('/api/bookings', { credentials: 'same-origin', cache: 'no-store' }),
      fetch('/api/farmers', { credentials: 'same-origin', cache: 'no-store' }),
      fetch('/api/equipment', { credentials: 'same-origin', cache: 'no-store' }),
      fetch('/api/villages', { credentials: 'same-origin', cache: 'no-store' }),
    ])
    if (bR.ok) setBookings((await bR.json()).data || [])
    if (fR.ok) setFarmers((await fR.json()).data || [])
    if (eR.ok) setEquipment((await eR.json()).data || [])
    if (vR.ok) setVillages((await vR.json()).data || [])
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  const filteredFarmers = useMemo(() => {
    if (categoryFilter === 'All') return farmers
    return farmers.filter((f) => extractFarmerCategory(f.notes) === categoryFilter)
  }, [farmers, categoryFilter])

  const filteredBookings = useMemo(() => {
    const q = search.trim().toLowerCase()
    return bookings.filter((b) => {
      const okStatus = statusFilter === 'All' || b.status === statusFilter
      const okQ =
        !q ||
        b.booking_code.toLowerCase().includes(q) ||
        (b.farmer_name || '').toLowerCase().includes(q) ||
        (b.equipment_name || '').toLowerCase().includes(q)
      return okStatus && okQ
    })
  }, [bookings, search, statusFilter])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!form.farmer_id) {
      setError('Please select a farmer or click "+ Add Farmer" to create one.')
      return
    }
    if (!form.equipment_id) {
      setError('Please select equipment. Add machinery in Equipment if the list is empty.')
      return
    }
    const res = await fetch('/api/bookings', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        rental_charge: Number(form.rental_charge),
        advance_paid: Number(form.advance_paid),
      }),
    })
    if (!res.ok) {
      setError((await res.json().catch(() => ({}))).error || 'Failed to create booking')
      return
    }
    const created = (await res.json().catch(() => null)) as {
      data?: Booking & { farmer_name?: string; equipment_name?: string }
    } | null
    if (created?.data) {
      const createdRow = created.data
      setBookings((prev) => [createdRow, ...prev.filter((row) => row.id !== createdRow.id)])
    }
    setModalOpen(false)
    setForm((prev) => ({ ...prev, notes: '' }))
    void loadData()
  }

  async function updateStatus(id: string, status: string) {
    await fetch('/api/bookings', {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    })
    void loadData()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bookings"
        description="Create and manage machinery rental bookings with farmer categories, conflict checks, and live status tracking"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setQuickFarmerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-white hover:bg-white/10 transition"
            >
              <UserPlus className="h-3.5 w-3.5 text-emerald-400" />
              Add Farmer
            </button>
            <button
              type="button"
              onClick={() => {
                setError(null)
                setModalOpen(true)
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition"
            >
              <Plus className="h-4 w-4" />
              New Booking
            </button>
          </div>
        }
      />

      {/* CRM KPI Summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="glass-card rounded-2xl border border-white/10 p-4">
          <p className="text-[11px] text-slate-400">Total Bookings</p>
          <p className="mt-1 text-xl font-bold text-white">{bookings.length}</p>
        </div>
        <div className="glass-card rounded-2xl border border-white/10 p-4">
          <p className="text-[11px] text-slate-400">Pending</p>
          <p className="mt-1 text-xl font-bold text-amber-300">{bookings.filter((b) => b.status === 'pending').length}</p>
        </div>
        <div className="glass-card rounded-2xl border border-white/10 p-4">
          <p className="text-[11px] text-slate-400">Active / Approved</p>
          <p className="mt-1 text-xl font-bold text-sky-300">
            {bookings.filter((b) => b.status === 'approved' || b.status === 'ongoing').length}
          </p>
        </div>
        <div className="glass-card rounded-2xl border border-white/10 p-4">
          <p className="text-[11px] text-slate-400">Completed</p>
          <p className="mt-1 text-xl font-bold text-emerald-300">{bookings.filter((b) => b.status === 'completed').length}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search booking code, farmer, or equipment..."
            className="w-full rounded-xl border border-white/10 bg-white/5 py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
        >
          <option value="All">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="ongoing">Ongoing</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {filteredBookings.length === 0 ? (
        <EmptyState title="No bookings found" description="Create your first equipment booking or adjust filters." />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="p-4">Code</th>
                <th className="p-4">Farmer</th>
                <th className="p-4">Equipment</th>
                <th className="p-4">Start</th>
                <th className="p-4">Total</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Update Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredBookings.map((b) => (
                <tr key={b.id} className="hover:bg-white/[0.02]">
                  <td className="p-4 font-mono text-emerald-300">{b.booking_code}</td>
                  <td className="p-4 text-white">{b.farmer_name || farmers.find((f) => f.id === b.farmer_id)?.full_name || '—'}</td>
                  <td className="p-4 text-slate-300">{b.equipment_name || '—'}</td>
                  <td className="p-4 text-slate-400">{formatIndianDateTime(b.start_datetime)}</td>
                  <td className="p-4 font-semibold text-white">{formatINR(b.total_amount)}</td>
                  <td className="p-4">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="p-4 text-right">
                    <select
                      aria-label={`Status for ${b.booking_code}`}
                      value={b.status}
                      onChange={(e) => void updateStatus(b.id, e.target.value)}
                      className="rounded-lg border border-white/10 bg-[#0d1424] px-2 py-1 text-[11px] text-white"
                    >
                      <option value="pending">Pending</option>
                      <option value="approved">Approved</option>
                      <option value="ongoing">Ongoing</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Booking">
        <form onSubmit={handleCreate} className="space-y-3">
          {error && <div className="rounded-xl bg-rose-500/10 p-3 text-xs text-rose-300">{error}</div>}

          <div>
            <label className="mb-1 block text-[11px] text-slate-400">
              Filter by Farmer Category / किसान श्रेणी
            </label>
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value)
                setForm((prev) => ({ ...prev, farmer_id: '' }))
              }}
              className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
            >
              <option value="All">All Categories / सभी श्रेणियाँ ({farmers.length})</option>
              {FARMER_CATEGORIES.map((cat) => {
                const count = farmers.filter((f) => extractFarmerCategory(f.notes) === cat.value).length
                return (
                  <option key={cat.value} value={cat.value}>
                    {cat.labelEn} ({cat.labelHi}) — {count}
                  </option>
                )
              })}
            </select>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-[11px] text-slate-400">Select Farmer / किसान चुनें *</label>
              <button
                type="button"
                onClick={() => setQuickFarmerOpen(true)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 hover:text-emerald-300"
              >
                <UserPlus className="h-3 w-3" />+ Add Farmer
              </button>
            </div>
            <select
              required
              value={form.farmer_id}
              onChange={(e) => setForm({ ...form, farmer_id: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
            >
              <option value="">
                {filteredFarmers.length === 0
                  ? 'No farmers found — click "+ Add Farmer" above'
                  : 'Select Farmer *'}
              </option>
              {filteredFarmers.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.full_name} · {f.mobile} [{extractFarmerCategory(f.notes)}]
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-[11px] text-slate-400">Select Equipment / उपकरण चुनें *</label>
              {equipment.length === 0 && (
                <Link href="/equipment" className="text-[11px] font-semibold text-amber-400 hover:text-amber-300">
                  + Add Equipment
                </Link>
              )}
            </div>
            <select
              required
              value={form.equipment_id}
              onChange={(e) => setForm({ ...form, equipment_id: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
            >
              <option value="">
                {equipment.length === 0 ? 'No equipment found — add in Equipment' : 'Select Equipment *'}
              </option>
              {equipment.map((eq) => (
                <option key={eq.id} value={eq.id}>
                  {eq.name} ({eq.status})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Start *</label>
              <input
                type="datetime-local"
                required
                value={form.start_datetime}
                onChange={(e) => setForm({ ...form, start_datetime: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">End *</label>
              <input
                type="datetime-local"
                required
                value={form.end_datetime}
                onChange={(e) => setForm({ ...form, end_datetime: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              required
              min="0"
              placeholder="Charge (₹)"
              value={form.rental_charge}
              onChange={(e) => setForm({ ...form, rental_charge: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <input
              type="number"
              min="0"
              placeholder="Advance Paid (₹)"
              value={form.advance_paid}
              onChange={(e) => setForm({ ...form, advance_paid: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
          </div>

          <input
            type="text"
            placeholder="Field / booking notes (optional)"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
          />

          <button type="submit" className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition">
            Create Booking
          </button>
        </form>
      </Modal>

      <QuickAddFarmerModal
        open={quickFarmerOpen}
        onClose={() => setQuickFarmerOpen(false)}
        villages={villages}
        onCreated={(newFarmer) => {
          setFarmers((prev) => [newFarmer, ...prev])
          setCategoryFilter('All')
          setForm((prev) => ({ ...prev, farmer_id: newFarmer.id }))
        }}
      />
    </div>
  )
}
