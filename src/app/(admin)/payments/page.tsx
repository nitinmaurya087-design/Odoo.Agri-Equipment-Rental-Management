'use client'

import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { PaymentRecord, Farmer, Invoice } from '@/types/database'
import { formatINR, formatIndianDate } from '@/lib/utils'
import { PageHeader, Modal, EmptyState } from '@/components/ui/DataUI'

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentRecord[]>([])
  const [farmers, setFarmers] = useState<Farmer[]>([])
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({ farmer_id: '', invoice_id: '', amount: '', payment_method: 'cash' as 'cash' | 'upi' })

  async function loadData() {
    const [pR, fR, iR] = await Promise.all([fetch('/api/payments'), fetch('/api/farmers'), fetch('/api/invoices')])
    if (pR.ok) setPayments((await pR.json()).data || [])
    if (fR.ok) setFarmers((await fR.json()).data || [])
    if (iR.ok) setInvoices((await iR.json()).data || [])
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    await fetch('/api/payments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, invoice_id: form.invoice_id || null, amount: Number(form.amount) }) })
    setModalOpen(false)
    void loadData()
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Payments & Farmer Dues" description="Cash & UPI collections with partial payment support" actions={<button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"><Plus className="h-4 w-4" />Record Payment</button>} />
      {payments.length === 0 ? <EmptyState title="No payments yet" description="Record Cash or UPI payments." /> : (
        <div className="glass-card rounded-2xl overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr className="border-b border-white/10 text-slate-400"><th className="p-4">Code</th><th className="p-4">Date</th><th className="p-4">Method</th><th className="p-4">Amount</th></tr></thead><tbody>{payments.map((p) => <tr key={p.id} className="border-b border-white/5"><td className="p-4 font-mono text-emerald-300">{p.payment_code}</td><td className="p-4 text-slate-400">{formatIndianDate(p.payment_date)}</td><td className="p-4 uppercase text-cyan-300">{p.payment_method}</td><td className="p-4 text-emerald-400 font-semibold">{formatINR(p.amount)}</td></tr>)}</tbody></table></div>
      )}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Record Payment"><form onSubmit={handleSave} className="space-y-3"><select required value={form.farmer_id} onChange={(e) => setForm({ ...form, farmer_id: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"><option value="">Select Farmer *</option>{farmers.map((f) => <option key={f.id} value={f.id}>{f.full_name}</option>)}</select><select value={form.invoice_id} onChange={(e) => setForm({ ...form, invoice_id: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"><option value="">Link Invoice (Optional)</option>{invoices.map((i) => <option key={i.id} value={i.id}>{i.invoice_number} (Due: ₹{i.balance_amount})</option>)}</select><input type="number" required placeholder="Amount (₹)" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><select value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value as 'cash' | 'upi' })} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"><option value="cash">Cash</option><option value="upi">UPI</option></select><button type="submit" className="w-full rounded-xl bg-emerald-500 py-2 text-xs font-semibold text-slate-950">Save</button></form></Modal>
    </div>
  )
}
