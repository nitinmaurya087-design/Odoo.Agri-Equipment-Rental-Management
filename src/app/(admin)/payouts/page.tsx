'use client'

import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { OperatorPayout, Operator } from '@/types/database'
import { formatINR } from '@/lib/utils'
import { PageHeader, StatusBadge, Modal, EmptyState } from '@/components/ui/DataUI'

export default function PayoutsPage() {
  const [payouts, setPayouts] = useState<OperatorPayout[]>([])
  const [operators, setOperators] = useState<Operator[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({ operator_id: '', period_start: '', period_end: '', rate_type: 'hourly' as 'hourly' | 'per_job', rate_amount: '150' })

  async function loadData() {
    const [pR, oR] = await Promise.all([fetch('/api/payouts'), fetch('/api/operators')])
    if (pR.ok) setPayouts((await pR.json()).data || [])
    if (oR.ok) setOperators((await oR.json()).data || [])
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    await fetch('/api/payouts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, rate_amount: Number(form.rate_amount) }) })
    setModalOpen(false)
    void loadData()
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Operator Payouts" description="Calculate operator earnings from verified completed jobs" actions={<button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"><Plus className="h-4 w-4" />Create Payout</button>} />
      {payouts.length === 0 ? <EmptyState title="No payouts yet" description="Create payouts from completed field jobs." /> : (
        <div className="glass-card rounded-2xl overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr className="border-b border-white/10 text-slate-400"><th className="p-4">Code</th><th className="p-4">Jobs</th><th className="p-4">Payable</th><th className="p-4">Status</th></tr></thead><tbody>{payouts.map((p) => <tr key={p.id} className="border-b border-white/5"><td className="p-4 font-mono text-emerald-300">{p.payout_code}</td><td className="p-4 text-slate-300">{p.total_jobs}</td><td className="p-4 text-white">{formatINR(p.payable_amount)}</td><td className="p-4"><StatusBadge status={p.status} /></td></tr>)}</tbody></table></div>
      )}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Operator Payout"><form onSubmit={handleCreate} className="space-y-3"><select required value={form.operator_id} onChange={(e) => setForm({ ...form, operator_id: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"><option value="">Select Operator *</option>{operators.map((op) => <option key={op.id} value={op.id}>{op.full_name}</option>)}</select><div className="grid grid-cols-2 gap-2"><input type="date" required value={form.period_start} onChange={(e) => setForm({ ...form, period_start: e.target.value })} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><input type="date" required value={form.period_end} onChange={(e) => setForm({ ...form, period_end: e.target.value })} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /></div><input type="number" placeholder="Rate (₹)" value={form.rate_amount} onChange={(e) => setForm({ ...form, rate_amount: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><button type="submit" className="w-full rounded-xl bg-emerald-500 py-2 text-xs font-semibold text-slate-950">Generate</button></form></Modal>
    </div>
  )
}
