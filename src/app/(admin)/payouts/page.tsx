'use client'

import { useEffect, useState } from 'react'
import { Plus, Wallet } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { OperatorPayout, Operator } from '@/types/database'
import { formatINR, formatIndianDate } from '@/lib/utils'
import { PageHeader, StatCard, StatusBadge, Modal, EmptyState } from '@/components/ui/DataUI'

export default function PayoutsPage() {
  const [payouts, setPayouts] = useState<OperatorPayout[]>([])
  const [operators, setOperators] = useState<Operator[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    operator_id: '',
    period_start: '',
    period_end: '',
    rate_type: 'hourly' as 'hourly' | 'per_job',
    rate_amount: '150',
    notes: '',
  })

  async function loadData() {
    const supabase = createClient()
    const [pRes, oRes] = await Promise.all([
      supabase
        .from('operator_payouts')
        .select('*, operator:operators(id, full_name, operator_code)')
        .order('created_at', { ascending: false }),
      supabase.from('operators').select('id, full_name').eq('is_archived', false),
    ])
    setPayouts((pRes.data as OperatorPayout[]) || [])
    setOperators((oRes.data as Operator[]) || [])
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    const res = await fetch('/api/payouts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        rate_amount: Number(form.rate_amount),
      }),
    })
    const json = await res.json()
    setSaving(false)
    if (!res.ok) {
      setError(json.error || 'Could not generate payout')
      return
    }
    setModalOpen(false)
    loadData()
  }

  async function markPaid(p: OperatorPayout) {
    const supabase = createClient()
    await supabase
      .from('operator_payouts')
      .update({
        status: 'paid',
        paid_amount: p.payable_amount,
        balance_amount: 0,
        payment_date: new Date().toISOString().slice(0, 10),
        payment_method: 'cash',
      })
      .eq('id', p.id)
    loadData()
  }

  const totalPayable = payouts.reduce((s, p) => s + Number(p.payable_amount || 0), 0)
  const totalPaid = payouts.reduce((s, p) => s + Number(p.paid_amount || 0), 0)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operator Payouts"
        description="Calculate operator compensation from verified completed jobs with duplicate prevention"
        actions={
          <button
            onClick={() => {
              setError(null)
              setModalOpen(true)
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950"
          >
            <Plus className="h-4 w-4" />
            Create Payout
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Payable" value={formatINR(totalPayable)} icon={<Wallet className="h-5 w-5" />} accent="cyan" />
        <StatCard label="Total Paid" value={formatINR(totalPaid)} icon={<Wallet className="h-5 w-5" />} accent="emerald" />
        <StatCard label="Pending Payout" value={formatINR(totalPayable - totalPaid)} icon={<Wallet className="h-5 w-5" />} accent="amber" />
      </div>

      {payouts.length === 0 ? (
        <EmptyState
          title="No operator payouts created"
          description="Generate a payout based on completed jobs and configurable hourly or per-job rates."
        />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="p-4 font-medium">Code</th>
                <th className="p-4 font-medium">Operator</th>
                <th className="p-4 font-medium">Period</th>
                <th className="p-4 font-medium">Jobs / Hrs</th>
                <th className="p-4 font-medium">Payable</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {payouts.map((p) => (
                <tr key={p.id}>
                  <td className="p-4 font-mono text-emerald-300">{p.payout_code}</td>
                  <td className="p-4 font-medium text-white">{p.operator?.full_name || '—'}</td>
                  <td className="p-4 text-slate-400">
                    {formatIndianDate(p.period_start)} – {formatIndianDate(p.period_end)}
                  </td>
                  <td className="p-4 text-slate-300">
                    {p.total_jobs} jobs • {p.total_hours} hrs
                  </td>
                  <td className="p-4 font-semibold text-white">{formatINR(p.payable_amount)}</td>
                  <td className="p-4">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="p-4 text-right">
                    {p.status !== 'paid' && (
                      <button
                        onClick={() => markPaid(p)}
                        className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-300"
                      >
                        Mark Paid
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Generate Operator Payout">
        <form onSubmit={handleGenerate} className="space-y-3">
          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
              {error}
            </div>
          )}
          <select
            required
            value={form.operator_id}
            onChange={(e) => setForm({ ...form, operator_id: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
          >
            <option value="">Select Operator *</option>
            {operators.map((op) => (
              <option key={op.id} value={op.id}>
                {op.full_name}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">From Date *</label>
              <input
                type="date"
                required
                value={form.period_start}
                onChange={(e) => setForm({ ...form, period_start: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">To Date *</label>
              <input
                type="date"
                required
                value={form.period_end}
                onChange={(e) => setForm({ ...form, period_end: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
            </div>
            <select
              value={form.rate_type}
              onChange={(e) => setForm({ ...form, rate_type: e.target.value as 'hourly' | 'per_job' })}
              className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
            >
              <option value="hourly">Hourly Rate</option>
              <option value="per_job">Per-Job Rate</option>
            </select>
            <input
              type="number"
              min="0"
              required
              placeholder="Rate (₹)"
              value={form.rate_amount}
              onChange={(e) => setForm({ ...form, rate_amount: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950"
          >
            {saving ? 'Calculating...' : 'Calculate & Create Payout'}
          </button>
        </form>
      </Modal>
    </div>
  )
}
