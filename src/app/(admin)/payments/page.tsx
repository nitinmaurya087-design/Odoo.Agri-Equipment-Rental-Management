'use client'

import { useEffect, useMemo, useState } from 'react'
import { Plus, IndianRupee, Copy, Check } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { PaymentRecord, Invoice, Farmer, FarmerLedgerEntry, Village } from '@/types/database'
import { formatINR, formatIndianDate } from '@/lib/utils'
import { PageHeader, StatCard, StatusBadge, Modal, EmptyState } from '@/components/ui/DataUI'

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentRecord[]>([])
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [farmers, setFarmers] = useState<Farmer[]>([])
  const [villages, setVillages] = useState<Village[]>([])
  const [ledger, setLedger] = useState<FarmerLedgerEntry[]>([])
  const [tab, setTab] = useState<'payments' | 'dues' | 'ledger' | 'villages'>('payments')
  const [modalOpen, setModalOpen] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    farmer_id: '',
    invoice_id: '',
    amount: '',
    payment_method: 'cash' as 'cash' | 'upi' | 'bank_transfer' | 'cheque',
    reference_number: '',
    notes: '',
  })

  async function loadData() {
    const supabase = createClient()
    const [pRes, iRes, fRes, vRes, lRes] = await Promise.all([
      supabase
        .from('payments')
        .select('*, farmer:farmers(id, full_name, mobile), invoice:invoices(id, invoice_number)')
        .order('payment_date', { ascending: false }),
      supabase
        .from('invoices')
        .select('*, farmer:farmers(id, full_name, mobile, village_id)')
        .neq('status', 'void')
        .order('invoice_date', { ascending: false }),
      supabase.from('farmers').select('id, full_name, village_id').eq('is_archived', false),
      supabase.from('villages').select('id, name').eq('is_archived', false),
      supabase
        .from('farmer_ledger_entries')
        .select('*, farmer:farmers(id, full_name)')
        .order('created_at', { ascending: false })
        .limit(100),
    ])
    setPayments((pRes.data as PaymentRecord[]) || [])
    setInvoices((iRes.data as Invoice[]) || [])
    setFarmers((fRes.data as Farmer[]) || [])
    setVillages((vRes.data as Village[]) || [])
    setLedger((lRes.data as FarmerLedgerEntry[]) || [])
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    const res = await fetch('/api/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmer_id: form.farmer_id,
        invoice_id: form.invoice_id || null,
        amount: Number(form.amount),
        payment_method: form.payment_method,
        reference_number: form.reference_number || null,
        notes: form.notes || null,
      }),
    })
    const json = await res.json()
    setSaving(false)
    if (!res.ok) {
      setError(json.error || 'Payment failed')
      return
    }
    setModalOpen(false)
    setForm({ farmer_id: '', invoice_id: '', amount: '', payment_method: 'cash', reference_number: '', notes: '' })
    loadData()
  }

  const totalCollected = payments
    .filter((p) => !p.is_reversed)
    .reduce((s, p) => s + Number(p.amount || 0), 0)
  const totalBilled = invoices.reduce((s, i) => s + Number(i.total_amount || 0), 0)
  const totalPending = invoices.reduce((s, i) => s + Number(i.balance_amount || 0), 0)
  const pendingInvoices = invoices.filter((i) => Number(i.balance_amount) > 0)

  const villageReport = useMemo(() => {
    const map: Record<string, { village: string; farmers: Set<string>; billed: number; pending: number }> = {}
    invoices.forEach((inv) => {
      const vid = inv.farmer?.village_id || 'unassigned'
      const vName = villages.find((v) => v.id === vid)?.name || 'Unassigned Village'
      if (!map[vid]) map[vid] = { village: vName, farmers: new Set(), billed: 0, pending: 0 }
      map[vid].farmers.add(inv.farmer_id)
      map[vid].billed += Number(inv.total_amount || 0)
      map[vid].pending += Number(inv.balance_amount || 0)
    })
    return Object.values(map)
  }, [invoices, villages])

  function copyHindiReminder(inv: Invoice) {
    const msg = `नमस्ते ${inv.farmer?.full_name || ''} जी, आपके बिल ${inv.invoice_number} के अंतर्गत ₹${inv.balance_amount} राशि बकाया है। कृपया जल्द ही Cash या UPI द्वारा भुगतान करें। धन्यवाद।`
    navigator.clipboard.writeText(msg)
    setCopiedId(inv.id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments & Farmer Dues"
        description="Cash & UPI collections, partial payments, farmer ledgers, and village-wise dues"
        actions={
          <button
            onClick={() => {
              setError(null)
              setModalOpen(true)
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950"
          >
            <Plus className="h-4 w-4" />
            Record Payment
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Billed" value={formatINR(totalBilled)} icon={<IndianRupee className="h-5 w-5" />} accent="cyan" />
        <StatCard label="Total Collected" value={formatINR(totalCollected)} icon={<IndianRupee className="h-5 w-5" />} accent="emerald" />
        <StatCard label="Pending Dues" value={formatINR(totalPending)} subtext={`${pendingInvoices.length} unpaid/partial invoices`} icon={<IndianRupee className="h-5 w-5" />} accent="amber" />
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'payments', label: 'Payment History' },
          { id: 'dues', label: 'Pending Dues & Reminders' },
          { id: 'ledger', label: 'Farmer Ledger' },
          { id: 'villages', label: 'Village-wise Outstanding' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            className={`rounded-xl px-4 py-2 text-xs font-medium ${
              tab === t.id ? 'bg-emerald-500 text-slate-950' : 'bg-white/5 text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'payments' && (
        <div className="glass-card rounded-2xl overflow-x-auto">
          {payments.length === 0 ? (
            <EmptyState title="No payments recorded" description="Record Cash or UPI payments against invoices." />
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="p-4 font-medium">Payment #</th>
                  <th className="p-4 font-medium">Farmer</th>
                  <th className="p-4 font-medium">Invoice</th>
                  <th className="p-4 font-medium">Method</th>
                  <th className="p-4 font-medium">Date</th>
                  <th className="p-4 font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-white/5">
                    <td className="p-4 font-mono text-emerald-300">{p.payment_code || 'PAY'}</td>
                    <td className="p-4 text-white">{p.farmer?.full_name || '—'}</td>
                    <td className="p-4 text-slate-400">{p.invoice?.invoice_number || 'On Account'}</td>
                    <td className="p-4 uppercase text-cyan-300">{p.payment_method}</td>
                    <td className="p-4 text-slate-400">{formatIndianDate(p.payment_date)}</td>
                    <td className="p-4 font-semibold text-emerald-400">{formatINR(p.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === 'dues' && (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="p-4 font-medium">Invoice #</th>
                <th className="p-4 font-medium">Farmer</th>
                <th className="p-4 font-medium">Outstanding</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium text-right">Hindi Reminder</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {pendingInvoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="p-4 font-mono text-emerald-300">{inv.invoice_number}</td>
                  <td className="p-4 text-white">{inv.farmer?.full_name || '—'}</td>
                  <td className="p-4 font-semibold text-amber-300">{formatINR(inv.balance_amount)}</td>
                  <td className="p-4">
                    <StatusBadge status={inv.status} />
                  </td>
                  <td className="p-4 text-right">
                    <button
                      onClick={() => copyHindiReminder(inv)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-white/10"
                    >
                      {copiedId === inv.id ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                      {copiedId === inv.id ? 'Copied' : 'Copy Hindi Msg'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'ledger' && (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="p-4 font-medium">Date</th>
                <th className="p-4 font-medium">Farmer</th>
                <th className="p-4 font-medium">Description</th>
                <th className="p-4 font-medium">Debit (₹)</th>
                <th className="p-4 font-medium">Credit (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {ledger.map((l) => (
                <tr key={l.id}>
                  <td className="p-4 text-slate-400">{formatIndianDate(l.entry_date)}</td>
                  <td className="p-4 text-white">{l.farmer?.full_name || '—'}</td>
                  <td className="p-4 text-slate-300">{l.description}</td>
                  <td className="p-4 text-amber-300">{l.debit > 0 ? formatINR(l.debit) : '—'}</td>
                  <td className="p-4 text-emerald-300">{l.credit > 0 ? formatINR(l.credit) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'villages' && (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="p-4 font-medium">Village</th>
                <th className="p-4 font-medium">Farmers</th>
                <th className="p-4 font-medium">Total Billed</th>
                <th className="p-4 font-medium">Collected</th>
                <th className="p-4 font-medium">Outstanding</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {villageReport.map((v) => (
                <tr key={v.village}>
                  <td className="p-4 font-medium text-white">{v.village}</td>
                  <td className="p-4 text-slate-300">{v.farmers.size}</td>
                  <td className="p-4 text-white">{formatINR(v.billed)}</td>
                  <td className="p-4 text-emerald-300">{formatINR(v.billed - v.pending)}</td>
                  <td className="p-4 font-semibold text-amber-300">{formatINR(v.pending)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Record Payment (Cash / UPI)">
        <form onSubmit={handleRecordPayment} className="space-y-3">
          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
              {error}
            </div>
          )}
          <select
            required
            value={form.farmer_id}
            onChange={(e) => setForm({ ...form, farmer_id: e.target.value, invoice_id: '' })}
            className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
          >
            <option value="">Select Farmer *</option>
            {farmers.map((f) => (
              <option key={f.id} value={f.id}>
                {f.full_name}
              </option>
            ))}
          </select>
          <select
            value={form.invoice_id}
            onChange={(e) => {
              const inv = invoices.find((i) => i.id === e.target.value)
              setForm({ ...form, invoice_id: e.target.value, amount: inv ? String(inv.balance_amount) : form.amount })
            }}
            className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
          >
            <option value="">Select Invoice (Optional)</option>
            {pendingInvoices
              .filter((i) => !form.farmer_id || i.farmer_id === form.farmer_id)
              .map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.invoice_number} (Due: ₹{inv.balance_amount})
                </option>
              ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              step="0.01"
              min="1"
              required
              placeholder="Amount (₹) *"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <select
              value={form.payment_method}
              onChange={(e) =>
                setForm({ ...form, payment_method: e.target.value as 'cash' | 'upi' | 'bank_transfer' | 'cheque' })
              }
              className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
            >
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="cheque">Cheque</option>
            </select>
          </div>
          <input
            placeholder="UPI / Transaction Reference (Optional)"
            value={form.reference_number}
            onChange={(e) => setForm({ ...form, reference_number: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
          />
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950"
          >
            {saving ? 'Recording...' : 'Save Payment'}
          </button>
        </form>
      </Modal>
    </div>
  )
}
