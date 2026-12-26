'use client'

import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { SmallTool } from '@/types/database'
import { formatINR } from '@/lib/utils'
import { PageHeader, StatusBadge, Modal, EmptyState } from '@/components/ui/DataUI'

export default function ToolsPage() {
  const [tools, setTools] = useState<SmallTool[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({ name: '', category: 'Sprayer', total_quantity: '5', daily_rate: '300', deposit_amount: '1000' })

  async function loadData() {
    const res = await fetch('/api/tools')
    if (res.ok) setTools((await res.json()).tools || [])
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function createTool(e: React.FormEvent) {
    e.preventDefault()
    await fetch('/api/tools', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, total_quantity: Number(form.total_quantity), daily_rate: Number(form.daily_rate), deposit_amount: Number(form.deposit_amount) }) })
    setModalOpen(false)
    void loadData()
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Small Tools Rental" description="Manage small tool stock, ₹300/day rate, and ₹1,000 security deposits" actions={<button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"><Plus className="h-4 w-4" />Add Tool</button>} />
      {tools.length === 0 ? <EmptyState title="No small tools added" description="Add agricultural tools to track inventory and deposits." /> : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">{tools.map((t) => <div key={t.id} className="glass-card rounded-2xl p-4 space-y-2"><div className="flex justify-between"><h3 className="text-sm font-semibold text-white">{t.name}</h3><StatusBadge status={t.condition} /></div><p className="text-xs text-slate-400">Stock: {t.available_quantity}/{t.total_quantity} • {formatINR(t.daily_rate)}/day</p></div>)}</div>
      )}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Small Tool"><form onSubmit={createTool} className="space-y-3"><input required placeholder="Tool Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><input type="number" min="1" value={form.total_quantity} onChange={(e) => setForm({ ...form, total_quantity: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><button type="submit" className="w-full rounded-xl bg-emerald-500 py-2 text-xs font-semibold text-slate-950">Save</button></form></Modal>
    </div>
  )
}
