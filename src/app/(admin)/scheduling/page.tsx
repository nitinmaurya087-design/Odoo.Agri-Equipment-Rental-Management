'use client'

import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { BookingAllocation, Booking, Equipment, Operator } from '@/types/database'
import { formatIndianDateTime } from '@/lib/utils'
import { PageHeader, StatusBadge, Modal, EmptyState } from '@/components/ui/DataUI'

export default function SchedulingPage() {
  const [allocations, setAllocations] = useState<BookingAllocation[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [operators, setOperators] = useState<Operator[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({ booking_id: '', equipment_id: '', operator_id: '', start_datetime: '', end_datetime: '' })

  async function loadData() {
    const [aR, bR, eR, oR] = await Promise.all([fetch('/api/allocations'), fetch('/api/bookings'), fetch('/api/equipment'), fetch('/api/operators')])
    if (aR.ok) setAllocations((await aR.json()).data || [])
    if (bR.ok) setBookings((await bR.json()).data || [])
    if (eR.ok) setEquipment((await eR.json()).data || [])
    if (oR.ok) setOperators((await oR.json()).data || [])
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleAllocate(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const res = await fetch('/api/allocations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, operator_id: form.operator_id || null }) })
    if (!res.ok) { setError((await res.json().catch(() => ({}))).error || 'Conflict detected'); return }
    setModalOpen(false)
    void loadData()
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Scheduling & Allocation" description="Assign equipment and operators with overlap conflict prevention" actions={<button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"><Plus className="h-4 w-4" />Assign Schedule</button>} />
      {allocations.length === 0 ? <EmptyState title="No allocations yet" description="Assign machinery and operators to bookings." /> : (
        <div className="glass-card rounded-2xl overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr className="border-b border-white/10 text-slate-400"><th className="p-4">Start</th><th className="p-4">End</th><th className="p-4">Status</th></tr></thead><tbody>{allocations.map((a) => <tr key={a.id} className="border-b border-white/5"><td className="p-4 text-white">{formatIndianDateTime(a.start_datetime)}</td><td className="p-4 text-slate-400">{formatIndianDateTime(a.end_datetime)}</td><td className="p-4"><StatusBadge status={a.status} /></td></tr>)}</tbody></table></div>
      )}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Assign Schedule"><form onSubmit={handleAllocate} className="space-y-3">{error && <div className="rounded-xl bg-rose-500/10 p-3 text-xs text-rose-300">{error}</div>}<select required value={form.booking_id} onChange={(e) => setForm({ ...form, booking_id: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"><option value="">Select Booking *</option>{bookings.map((b) => <option key={b.id} value={b.id}>{b.booking_code}</option>)}</select><select required value={form.equipment_id} onChange={(e) => setForm({ ...form, equipment_id: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"><option value="">Select Equipment *</option>{equipment.map((eq) => <option key={eq.id} value={eq.id}>{eq.name}</option>)}</select><select value={form.operator_id} onChange={(e) => setForm({ ...form, operator_id: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"><option value="">Select Operator</option>{operators.map((op) => <option key={op.id} value={op.id}>{op.full_name}</option>)}</select><div className="grid grid-cols-2 gap-2"><input type="datetime-local" required value={form.start_datetime} onChange={(e) => setForm({ ...form, start_datetime: e.target.value })} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><input type="datetime-local" required value={form.end_datetime} onChange={(e) => setForm({ ...form, end_datetime: e.target.value })} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /></div><button type="submit" className="w-full rounded-xl bg-emerald-500 py-2 text-xs font-semibold text-slate-950">Confirm</button></form></Modal>
    </div>
  )
}
