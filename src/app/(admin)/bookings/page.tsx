'use client'

import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { Booking, Farmer, Equipment } from '@/types/database'
import { formatINR, formatIndianDateTime } from '@/lib/utils'
import { PageHeader, StatusBadge, Modal, EmptyState } from '@/components/ui/DataUI'

export default function BookingsPage() {
  const [bookings, setBookings] = useState<Array<Booking & { farmer_name?: string; equipment_name?: string }>>([])
  const [farmers, setFarmers] = useState<Farmer[]>([])
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({ farmer_id: '', equipment_id: '', start_datetime: '', end_datetime: '', rental_charge: '1000', advance_paid: '0' })

  async function loadData() {
    const [bR, fR, eR] = await Promise.all([fetch('/api/bookings'), fetch('/api/farmers'), fetch('/api/equipment')])
    if (bR.ok) setBookings((await bR.json()).data || [])
    if (fR.ok) setFarmers((await fR.json()).data || [])
    if (eR.ok) setEquipment((await eR.json()).data || [])
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, rental_charge: Number(form.rental_charge), advance_paid: Number(form.advance_paid) }),
    })
    if (!res.ok) {
      setError((await res.json().catch(() => ({}))).error || 'Failed to create booking')
      return
    }
    setModalOpen(false)
    void loadData()
  }

  async function updateStatus(id: string, status: string) {
    await fetch('/api/bookings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status }) })
    void loadData()
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Bookings" description="Create and approve machinery rental bookings with conflict protection" actions={<button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"><Plus className="h-4 w-4" />New Booking</button>} />
      {bookings.length === 0 ? <EmptyState title="No bookings yet" description="Create your first equipment booking." /> : (
        <div className="glass-card rounded-2xl overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr className="border-b border-white/10 text-slate-400"><th className="p-4">Code</th><th className="p-4">Farmer</th><th className="p-4">Equipment</th><th className="p-4">Start</th><th className="p-4">Total</th><th className="p-4">Status</th><th className="p-4 text-right">Action</th></tr></thead><tbody className="divide-y divide-white/5">{bookings.map((b) => <tr key={b.id}><td className="p-4 font-mono text-emerald-300">{b.booking_code}</td><td className="p-4 text-white">{b.farmer_name || '—'}</td><td className="p-4 text-slate-300">{b.equipment_name || '—'}</td><td className="p-4 text-slate-400">{formatIndianDateTime(b.start_datetime)}</td><td className="p-4 font-semibold text-white">{formatINR(b.total_amount)}</td><td className="p-4"><StatusBadge status={b.status} /></td><td className="p-4 text-right">{b.status === 'pending' && <button onClick={() => updateStatus(b.id, 'approved')} className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] text-emerald-300">Approve</button>}</td></tr>)}</tbody></table></div>
      )}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Booking"><form onSubmit={handleCreate} className="space-y-3">{error && <div className="rounded-xl bg-rose-500/10 p-3 text-xs text-rose-300">{error}</div>}<select required value={form.farmer_id} onChange={(e) => setForm({ ...form, farmer_id: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"><option value="">Select Farmer *</option>{farmers.map((f) => <option key={f.id} value={f.id}>{f.full_name}</option>)}</select><select required value={form.equipment_id} onChange={(e) => setForm({ ...form, equipment_id: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"><option value="">Select Equipment *</option>{equipment.map((eq) => <option key={eq.id} value={eq.id}>{eq.name}</option>)}</select><div className="grid grid-cols-2 gap-2"><input type="datetime-local" required value={form.start_datetime} onChange={(e) => setForm({ ...form, start_datetime: e.target.value })} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><input type="datetime-local" required value={form.end_datetime} onChange={(e) => setForm({ ...form, end_datetime: e.target.value })} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /></div><input type="number" required placeholder="Charge (₹)" value={form.rental_charge} onChange={(e) => setForm({ ...form, rental_charge: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><button type="submit" className="w-full rounded-xl bg-emerald-500 py-2 text-xs font-semibold text-slate-950">Create</button></form></Modal>
    </div>
  )
}
