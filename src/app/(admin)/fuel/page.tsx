'use client'

import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { FuelEntry, Equipment } from '@/types/database'
import { formatINR, formatIndianDate } from '@/lib/utils'
import { PageHeader, Modal, EmptyState } from '@/components/ui/DataUI'

export default function FuelPage() {
  const [entries, setEntries] = useState<FuelEntry[]>([])
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({ equipment_id: '', quantity_litres: '10', total_cost: '950', purchase_date: '' })

  async function loadData() {
    const [fR, eR] = await Promise.all([fetch('/api/fuel'), fetch('/api/equipment')])
    if (fR.ok) setEntries((await fR.json()).data || [])
    if (eR.ok) setEquipment((await eR.json()).data || [])
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    await fetch('/api/fuel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, quantity_litres: Number(form.quantity_litres), total_cost: Number(form.total_cost) }) })
    setModalOpen(false)
    void loadData()
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Fuel / Diesel Management" description="Track machine diesel fills and expenses" actions={<button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"><Plus className="h-4 w-4" />Add Fuel</button>} />
      {entries.length === 0 ? <EmptyState title="No fuel entries" description="Log your first diesel purchase." /> : (
        <div className="glass-card rounded-2xl overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr className="border-b border-white/10 text-slate-400"><th className="p-4">Code</th><th className="p-4">Date</th><th className="p-4">Litres</th><th className="p-4">Cost</th></tr></thead><tbody>{entries.map((f) => <tr key={f.id} className="border-b border-white/5"><td className="p-4 font-mono text-emerald-300">{f.entry_code}</td><td className="p-4 text-slate-400">{formatIndianDate(f.purchase_date)}</td><td className="p-4 text-cyan-300">{f.quantity_litres} L</td><td className="p-4 text-white">{formatINR(f.total_cost)}</td></tr>)}</tbody></table></div>
      )}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Fuel Entry"><form onSubmit={handleSave} className="space-y-3"><select required value={form.equipment_id} onChange={(e) => setForm({ ...form, equipment_id: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"><option value="">Select Machine *</option>{equipment.map((eq) => <option key={eq.id} value={eq.id}>{eq.name}</option>)}</select><input type="date" required value={form.purchase_date} onChange={(e) => setForm({ ...form, purchase_date: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><input type="number" step="0.1" placeholder="Litres" value={form.quantity_litres} onChange={(e) => setForm({ ...form, quantity_litres: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><input type="number" step="0.1" placeholder="Total Cost (₹)" value={form.total_cost} onChange={(e) => setForm({ ...form, total_cost: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><button type="submit" className="w-full rounded-xl bg-emerald-500 py-2 text-xs font-semibold text-slate-950">Save</button></form></Modal>
    </div>
  )
}
