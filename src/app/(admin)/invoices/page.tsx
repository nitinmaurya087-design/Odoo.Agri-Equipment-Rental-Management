'use client'

import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { Invoice, Farmer } from '@/types/database'
import { formatINR, formatIndianDate } from '@/lib/utils'
import { PageHeader, StatusBadge, Modal, EmptyState } from '@/components/ui/DataUI'

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [farmers, setFarmers] = useState<Farmer[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({ farmer_id: '', billing_mode: 'hourly' as 'hourly' | 'area' | 'flat', quantity: '1', unit_label: 'hours', unit_rate: '1000' })

  async function loadData() {
    const [iR, fR] = await Promise.all([fetch('/api/invoices'), fetch('/api/farmers')])
    if (iR.ok) setInvoices((await iR.json()).data || [])
    if (fR.ok) setFarmers((await fR.json()).data || [])
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault()
    await fetch('/api/invoices', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, quantity: Number(form.quantity), unit_rate: Number(form.unit_rate) }) })
    setModalOpen(false)
    void loadData()
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Billing & Invoices" description="GST-free agricultural service invoices" actions={<button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"><Plus className="h-4 w-4" />Generate Invoice</button>} />
      {invoices.length === 0 ? <EmptyState title="No invoices yet" description="Generate GST-free invoices for completed jobs." /> : (
        <div className="glass-card rounded-2xl overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr className="border-b border-white/10 text-slate-400"><th className="p-4">Invoice #</th><th className="p-4">Date</th><th className="p-4">Total</th><th className="p-4">Balance</th><th className="p-4">Status</th></tr></thead><tbody>{invoices.map((inv) => <tr key={inv.id} className="border-b border-white/5"><td className="p-4 font-mono text-emerald-300">{inv.invoice_number}</td><td className="p-4 text-slate-400">{formatIndianDate(inv.invoice_date)}</td><td className="p-4 text-white">{formatINR(inv.total_amount)}</td><td className="p-4 text-amber-300">{formatINR(inv.balance_amount)}</td><td className="p-4"><StatusBadge status={inv.status} /></td></tr>)}</tbody></table></div>
      )}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Generate GST-Free Invoice"><form onSubmit={handleGenerate} className="space-y-3"><select required value={form.farmer_id} onChange={(e) => setForm({ ...form, farmer_id: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"><option value="">Select Farmer *</option>{farmers.map((f) => <option key={f.id} value={f.id}>{f.full_name}</option>)}</select><input type="number" step="0.1" placeholder="Quantity" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><input type="number" step="0.1" placeholder="Rate (₹)" value={form.unit_rate} onChange={(e) => setForm({ ...form, unit_rate: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><button type="submit" className="w-full rounded-xl bg-emerald-500 py-2 text-xs font-semibold text-slate-950">Generate</button></form></Modal>
    </div>
  )
}
