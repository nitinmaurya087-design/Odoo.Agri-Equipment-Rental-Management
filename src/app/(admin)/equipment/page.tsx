'use client'

import { useEffect, useState } from 'react'
import { Plus, Tractor } from 'lucide-react'
import { Equipment, EquipmentCategory } from '@/types/database'
import { formatINR } from '@/lib/utils'
import { PageHeader, StatusBadge, Modal, EmptyState } from '@/components/ui/DataUI'

const CATEGORIES: EquipmentCategory[] = ['tractor', 'rotavator', 'cultivator', 'seed_drill', 'harvester', 'thresher', 'sprayer', 'plough', 'other']

export default function EquipmentPage() {
  const [items, setItems] = useState<Equipment[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({ name: '', category: 'tractor' as EquipmentCategory, brand: '', hourly_rate: '1000', daily_rate: '3500', per_acre_rate: '900' })

  async function loadData() {
    const res = await fetch('/api/equipment')
    if (res.ok) setItems((await res.json()).data || [])
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    await fetch('/api/equipment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, hourly_rate: Number(form.hourly_rate), daily_rate: Number(form.daily_rate), per_acre_rate: Number(form.per_acre_rate) }),
    })
    setModalOpen(false)
    void loadData()
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Equipment Fleet" description="Manage tractors, harvesters, rotavators, and rates" actions={<button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"><Plus className="h-4 w-4" />Add Equipment</button>} />
      {items.length === 0 ? <EmptyState title="No equipment added" description="Add agricultural machinery to start accepting bookings." /> : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">{items.map((eq) => (
          <div key={eq.id} className="glass-card rounded-2xl p-5 space-y-3">
            <div className="flex justify-between"><div className="flex items-center gap-2"><Tractor className="h-5 w-5 text-emerald-400" /><div><h3 className="text-sm font-semibold text-white">{eq.name}</h3><p className="text-[11px] text-slate-400 capitalize">{eq.category}</p></div></div><StatusBadge status={eq.status} /></div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs bg-white/5 rounded-xl p-2.5"><div><p className="text-[10px] text-slate-400">Hourly</p><p className="text-white font-semibold">{formatINR(eq.hourly_rate)}</p></div><div><p className="text-[10px] text-slate-400">Daily</p><p className="text-white font-semibold">{formatINR(eq.daily_rate)}</p></div><div><p className="text-[10px] text-slate-400">Acre</p><p className="text-emerald-300 font-semibold">{formatINR(eq.per_acre_rate)}</p></div></div>
          </div>
        ))}</div>
      )}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Equipment"><form onSubmit={handleCreate} className="space-y-3"><input required placeholder="Equipment Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as EquipmentCategory })} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white capitalize">{CATEGORIES.map((c) => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}</select><div className="grid grid-cols-3 gap-2"><input type="number" placeholder="₹/hr" value={form.hourly_rate} onChange={(e) => setForm({ ...form, hourly_rate: e.target.value })} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><input type="number" placeholder="₹/day" value={form.daily_rate} onChange={(e) => setForm({ ...form, daily_rate: e.target.value })} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><input type="number" placeholder="₹/acre" value={form.per_acre_rate} onChange={(e) => setForm({ ...form, per_acre_rate: e.target.value })} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /></div><button type="submit" className="w-full rounded-xl bg-emerald-500 py-2 text-xs font-semibold text-slate-950">Save</button></form></Modal>
    </div>
  )
}
