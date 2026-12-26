'use client'

import { useEffect, useState } from 'react'
import { Plus, Printer, Search } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Invoice, Job, Farmer, Equipment } from '@/types/database'
import { formatINR, formatIndianDate } from '@/lib/utils'
import { PageHeader, StatusBadge, Modal, EmptyState } from '@/components/ui/DataUI'

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [jobs, setJobs] = useState<Job[]>([])
  const [farmers, setFarmers] = useState<Farmer[]>([])
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null)
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    job_id: '',
    farmer_id: '',
    equipment_id: '',
    billing_mode: 'hourly' as 'hourly' | 'area' | 'flat',
    quantity: '1',
    unit_label: 'hours',
    unit_rate: '600',
    additional_charges: '0',
    discount: '0',
    due_date: '',
    notes: '',
  })

  async function loadData() {
    setLoading(true)
    const supabase = createClient()
    const [iRes, jRes, fRes, eRes] = await Promise.all([
      supabase
        .from('invoices')
        .select('*, farmer:farmers(id, full_name, mobile), equipment:equipment(id, name), job:jobs(id, job_code, work_type)')
        .order('created_at', { ascending: false }),
      supabase
        .from('jobs')
        .select('id, job_code, work_type, farmer_id, equipment_id, booking_id, operating_hours, area_covered, charges, status')
        .eq('status', 'completed')
        .order('job_date', { ascending: false }),
      supabase.from('farmers').select('id, full_name').eq('is_archived', false),
      supabase.from('equipment').select('id, name, hourly_rate, per_acre_rate').eq('is_archived', false),
    ])
    setInvoices((iRes.data as Invoice[]) || [])
    setJobs((jRes.data as Job[]) || [])
    setFarmers((fRes.data as Farmer[]) || [])
    setEquipment((eRes.data as Equipment[]) || [])
    setLoading(false)
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  function handleJobSelect(jobId: string) {
    const job = jobs.find((j) => j.id === jobId)
    if (!job) {
      setForm({ ...form, job_id: jobId })
      return
    }
    const eq = equipment.find((e) => e.id === job.equipment_id)
    setForm({
      ...form,
      job_id: job.id,
      farmer_id: job.farmer_id,
      equipment_id: job.equipment_id,
      billing_mode: 'hourly',
      quantity: String(job.operating_hours || 1),
      unit_label: 'hours',
      unit_rate: String(eq?.hourly_rate || job.charges || 0),
    })
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    const selectedJob = jobs.find((j) => j.id === form.job_id)

    const res = await fetch('/api/invoices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        job_id: form.job_id || null,
        booking_id: selectedJob?.booking_id || null,
        farmer_id: form.farmer_id,
        equipment_id: form.equipment_id || null,
        billing_mode: form.billing_mode,
        quantity: Number(form.quantity),
        unit_label: form.unit_label,
        unit_rate: Number(form.unit_rate),
        additional_charges: Number(form.additional_charges),
        discount: Number(form.discount),
        due_date: form.due_date || null,
        notes: form.notes || null,
      }),
    })
    const json = await res.json()
    setSaving(false)
    if (!res.ok) {
      setError(json.error || 'Could not generate invoice.')
      return
    }
    setModalOpen(false)
    loadData()
  }

  const filtered = invoices.filter((inv) => {
    const matchStatus = statusFilter === 'all' || inv.status === statusFilter
    const q = search.toLowerCase()
    const matchSearch =
      !q ||
      inv.invoice_number.toLowerCase().includes(q) ||
      (inv.farmer?.full_name || '').toLowerCase().includes(q)
    return matchStatus && matchSearch
  })

  const estSubtotal = Number(form.quantity || 0) * Number(form.unit_rate || 0)
  const estTotal = Math.max(
    0,
    estSubtotal + Number(form.additional_charges || 0) - Number(form.discount || 0)
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Billing & Invoices"
        description="GST-free agricultural rental invoices linked to completed jobs and farmer payments"
        actions={
          <button
            onClick={() => {
              setError(null)
              setModalOpen(true)
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950"
          >
            <Plus className="h-4 w-4" />
            Generate Invoice
          </button>
        }
      />

      <div className="glass-card rounded-2xl p-4 flex flex-col sm:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice # or farmer..."
            className="w-full rounded-xl border border-white/10 bg-white/5 py-2 pl-9 pr-3 text-xs text-white"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {['all', 'unpaid', 'partial', 'paid'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium capitalize ${
                statusFilter === st ? 'bg-emerald-500 text-slate-950' : 'bg-white/5 text-slate-300'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="glass-card rounded-2xl p-8 text-center text-xs text-slate-400">
          Loading invoices...
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No invoices found"
          description="Generate GST-free invoices from completed field jobs."
        />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="p-4 font-medium">Invoice #</th>
                <th className="p-4 font-medium">Farmer</th>
                <th className="p-4 font-medium">Job Ref</th>
                <th className="p-4 font-medium">Date</th>
                <th className="p-4 font-medium">Total (No GST)</th>
                <th className="p-4 font-medium">Paid</th>
                <th className="p-4 font-medium">Balance</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium text-right">PDF / Print</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.map((inv) => (
                <tr key={inv.id} className="hover:bg-white/5">
                  <td className="p-4 font-mono text-emerald-300">{inv.invoice_number}</td>
                  <td className="p-4 font-medium text-white">{inv.farmer?.full_name || '—'}</td>
                  <td className="p-4 text-slate-400">{inv.job?.job_code || 'Manual'}</td>
                  <td className="p-4 text-slate-400">{formatIndianDate(inv.invoice_date)}</td>
                  <td className="p-4 font-semibold text-white">{formatINR(inv.total_amount)}</td>
                  <td className="p-4 text-emerald-300">{formatINR(inv.paid_amount)}</td>
                  <td className="p-4 text-amber-300">{formatINR(inv.balance_amount)}</td>
                  <td className="p-4">
                    <StatusBadge status={inv.status} />
                  </td>
                  <td className="p-4 text-right">
                    <button
                      onClick={() => setPreviewInvoice(inv)}
                      className="rounded-lg bg-white/5 p-1.5 text-slate-300 hover:bg-white/10"
                      aria-label="Print invoice"
                    >
                      <Printer className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Generate GST-Free Invoice">
        <form onSubmit={handleGenerate} className="space-y-3">
          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
              {error}
            </div>
          )}
          <select
            value={form.job_id}
            onChange={(e) => handleJobSelect(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
          >
            <option value="">Select Completed Job (Optional)</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.job_code} — {j.work_type} ({j.operating_hours || 0} hrs)
              </option>
            ))}
          </select>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              required
              value={form.farmer_id}
              onChange={(e) => setForm({ ...form, farmer_id: e.target.value })}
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
              value={form.billing_mode}
              onChange={(e) => {
                const mode = e.target.value as 'hourly' | 'area' | 'flat'
                setForm({
                  ...form,
                  billing_mode: mode,
                  unit_label: mode === 'hourly' ? 'hours' : mode === 'area' ? 'acres' : 'job',
                })
              }}
              className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
            >
              <option value="hourly">Hourly Billing</option>
              <option value="area">Area-Based Billing</option>
              <option value="flat">Flat Rate</option>
            </select>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              placeholder="Quantity (Hours / Acres)"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <input
              type="number"
              step="0.01"
              min="0"
              required
              placeholder="Rate per Unit (₹)"
              value={form.unit_rate}
              onChange={(e) => setForm({ ...form, unit_rate: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="Additional Charges (₹)"
              value={form.additional_charges}
              onChange={(e) => setForm({ ...form, additional_charges: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="Discount (₹)"
              value={form.discount}
              onChange={(e) => setForm({ ...form, discount: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
          </div>
          <div className="rounded-xl bg-white/5 p-3 flex justify-between text-xs">
            <span className="text-slate-400">Net Payable (GST-Free):</span>
            <span className="font-bold text-emerald-400">{formatINR(estTotal)}</span>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950"
          >
            {saving ? 'Generating...' : 'Generate Invoice'}
          </button>
        </form>
      </Modal>

      <Modal
        open={!!previewInvoice}
        onClose={() => setPreviewInvoice(null)}
        title={`Invoice — ${previewInvoice?.invoice_number || ''}`}
      >
        {previewInvoice && (
          <div className="space-y-4 text-xs">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 space-y-3">
              <div className="flex justify-between border-b border-white/10 pb-3">
                <div>
                  <p className="text-sm font-bold text-white">KrishiFleet OS</p>
                  <p className="text-[11px] text-slate-400">[Configurable Business Address]</p>
                  <p className="text-[10px] text-emerald-300 mt-1">GST-Free Agricultural Service Invoice</p>
                </div>
                <div className="text-right">
                  <p className="font-mono font-semibold text-emerald-300">{previewInvoice.invoice_number}</p>
                  <p className="text-slate-400">Date: {formatIndianDate(previewInvoice.invoice_date)}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="text-[10px] uppercase text-slate-400">Billed To</p>
                  <p className="font-semibold text-white">{previewInvoice.farmer?.full_name}</p>
                  <p className="text-slate-400">{previewInvoice.farmer?.mobile || ''}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] uppercase text-slate-400">Equipment / Job</p>
                  <p className="text-white">{previewInvoice.equipment?.name || 'Machinery Service'}</p>
                  <p className="text-slate-400">{previewInvoice.job?.job_code || ''}</p>
                </div>
              </div>
              <div className="border-t border-white/10 pt-3 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-400">
                    {previewInvoice.quantity} {previewInvoice.unit_label} × {formatINR(previewInvoice.unit_rate)}
                  </span>
                  <span className="text-white">{formatINR(previewInvoice.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Additional Charges</span>
                  <span className="text-white">{formatINR(previewInvoice.additional_charges)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Discount</span>
                  <span className="text-rose-300">- {formatINR(previewInvoice.discount)}</span>
                </div>
                <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-bold">
                  <span className="text-white">Total (GST-Free)</span>
                  <span className="text-emerald-400">{formatINR(previewInvoice.total_amount)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Paid</span>
                  <span className="text-emerald-300">{formatINR(previewInvoice.paid_amount)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Balance Due</span>
                  <span className="font-semibold text-amber-300">{formatINR(previewInvoice.balance_amount)}</span>
                </div>
              </div>
            </div>
            <button
              onClick={() => window.print()}
              className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950"
            >
              Print / Save as PDF
            </button>
          </div>
        )}
      </Modal>
    </div>
  )
}
