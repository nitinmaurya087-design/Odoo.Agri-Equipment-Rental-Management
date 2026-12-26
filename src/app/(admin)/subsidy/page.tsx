'use client'

import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { SubsidyApplication } from '@/types/database'
import { formatINR } from '@/lib/utils'
import { PageHeader, StatusBadge, Modal, EmptyState } from '@/components/ui/DataUI'

export default function SubsidyPage() {
  const [apps, setApps] = useState<SubsidyApplication[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({ machine_name: '', purchase_price: '', subsidy_percentage: '40' })

  async function loadData() {
    const res = await fetch('/api/subsidies')
    if (res.ok) setApps((await res.json()).data || [])
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    await fetch('/api/subsidies', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, purchase_price: Number(form.purchase_price), subsidy_percentage: Number(form.subsidy_percentage) }) })
    setModalOpen(false)
    void loadData()
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Subsidy Tracking" description="Track Combine Harvester & machinery subsidy claims (40% configurable estimate)" actions={<button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"><Plus className="h-4 w-4" />New Application</button>} />
      {apps.length === 0 ? <EmptyState title="No subsidy applications" description="Add a Combine Harvester subsidy claim." /> : (
        <div className="glass-card rounded-2xl overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr className="border-b border-white/10 text-slate-400"><th className="p-4">Code</th><th className="p-4">Machine</th><th className="p-4">Price</th><th className="p-4">Est. Subsidy</th><th className="p-4">Status</th></tr></thead><tbody>{apps.map((a) => <tr key={a.id} className="border-b border-white/5"><td className="p-4 font-mono text-emerald-300">{a.application_code}</td><td className="p-4 text-white">{a.machine_name}</td><td className="p-4 text-white">{formatINR(a.purchase_price)}</td><td className="p-4 text-cyan-300">{formatINR(a.estimated_subsidy_amount)}</td><td className="p-4"><StatusBadge status={a.status} /></td></tr>)}</tbody></table></div>
      )}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Subsidy Application"><form onSubmit={handleSave} className="space-y-3"><input required placeholder="Machine Name *" value={form.machine_name} onChange={(e) => setForm({ ...form, machine_name: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><input type="number" required placeholder="Purchase Price (₹)" value={form.purchase_price} onChange={(e) => setForm({ ...form, purchase_price: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><input type="number" min="0" max="100" value={form.subsidy_percentage} onChange={(e) => setForm({ ...form, subsidy_percentage: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><button type="submit" className="w-full rounded-xl bg-emerald-500 py-2 text-xs font-semibold text-slate-950">Save</button></form></Modal>
    </div>
  )
}
