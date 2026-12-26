'use client'

import { useEffect, useState } from 'react'
import { Plus, HardHat } from 'lucide-react'
import { Operator } from '@/types/database'
import { PageHeader, StatusBadge, Modal, EmptyState } from '@/components/ui/DataUI'

export default function OperatorsPage() {
  const [operators, setOperators] = useState<Operator[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({ full_name: '', mobile: '', experience_years: '2' })

  async function loadData() {
    const res = await fetch('/api/operators')
    if (res.ok) setOperators((await res.json()).data || [])
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    await fetch('/api/operators', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, experience_years: Number(form.experience_years) }),
    })
    setModalOpen(false)
    void loadData()
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Operators" description="Manage machine operators and availability" actions={<button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"><Plus className="h-4 w-4" />Add Operator</button>} />
      {operators.length === 0 ? <EmptyState title="No operators yet" description="Add operators to assign them to field jobs." /> : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">{operators.map((op) => (
          <div key={op.id} className="glass-card rounded-2xl p-5 flex justify-between items-center">
            <div className="flex items-center gap-3"><HardHat className="h-5 w-5 text-cyan-400" /><div><p className="text-sm font-semibold text-white">{op.full_name}</p><p className="text-xs text-slate-400">{op.mobile} • {op.experience_years} yrs</p></div></div>
            <StatusBadge status={op.status} />
          </div>
        ))}</div>
      )}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Operator"><form onSubmit={handleCreate} className="space-y-3"><input required placeholder="Full Name *" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><input required placeholder="Mobile *" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><input type="number" min="0" value={form.experience_years} onChange={(e) => setForm({ ...form, experience_years: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><button type="submit" className="w-full rounded-xl bg-emerald-500 py-2 text-xs font-semibold text-slate-950">Save</button></form></Modal>
    </div>
  )
}
