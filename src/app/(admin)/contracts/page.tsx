'use client'

import { useEffect, useState } from 'react'
import { Plus, FileSignature } from 'lucide-react'
import { CONTRACT_STATUSES } from '@/lib/erp-rules'
import { formatINR } from '@/lib/utils'
import { Farmer, Equipment } from '@/types/database'
import { PageHeader, Modal, EmptyState, StatusBadge } from '@/components/ui/DataUI'

interface ContractRow {
  id: string
  contract_code: string
  revision_no: number
  farmer_name?: string | null
  equipment_name?: string | null
  status: string
  pricing_model: string
  unit_rate: number
  duration_units: number
  security_deposit: number
  damage_charges: number
  late_return_charges: number
  total_amount: number
  start_date?: string | null
  expected_return_date?: string | null
}

export default function ContractsPage() {
  const [contracts, setContracts] = useState<ContractRow[]>([])
  const [farmers, setFarmers] = useState<Farmer[]>([])
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    farmer_id: '',
    equipment_id: '',
    pricing_model: 'hourly',
    unit_rate: '1000',
    duration_units: '4',
    security_deposit: '0',
    start_date: '',
    expected_return_date: '',
    delivery_location: '',
    terms: 'GST-free agricultural machinery hire agreement.',
  })

  async function loadData() {
    const [cR, fR, eR] = await Promise.all([
      fetch('/api/contracts', { credentials: 'same-origin', cache: 'no-store' }),
      fetch('/api/farmers', { credentials: 'same-origin', cache: 'no-store' }),
      fetch('/api/equipment', { credentials: 'same-origin', cache: 'no-store' }),
    ])
    if (cR.ok) setContracts((await cR.json()).data || [])
    if (fR.ok) setFarmers((await fR.json()).data || [])
    if (eR.ok) setEquipment((await eR.json()).data || [])
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const res = await fetch('/api/contracts', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        farmer_id: form.farmer_id || null,
        equipment_id: form.equipment_id || null,
        unit_rate: Number(form.unit_rate || 0),
        duration_units: Number(form.duration_units || 1),
        security_deposit: Number(form.security_deposit || 0),
      }),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) {
      setError(json.error || 'Could not create rental contract.')
      return
    }
    if (json.data) {
      const fName = farmers.find((f) => f.id === form.farmer_id)?.full_name || null
      const eqName = equipment.find((eq) => eq.id === form.equipment_id)?.name || null
      setContracts((prev) => [{ ...json.data, farmer_name: fName, equipment_name: eqName }, ...prev])
    }
    setModalOpen(false)
    void loadData()
  }

  async function updateStatus(id: string, status: string) {
    await fetch('/api/contracts', {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    })
    void loadData()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rental Contracts"
        description="Quotation → Approval → Active → Extension → Return Pending → Closure (GST-free agricultural hire)"
        actions={
          <button
            type="button"
            onClick={() => { setError(null); setModalOpen(true) }}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"
          >
            <Plus className="h-4 w-4" /> New Quotation / Contract
          </button>
        }
      />

      {contracts.length === 0 ? (
        <EmptyState title="No rental contracts yet" description="Create a quotation to begin the contract lifecycle." />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="p-4">Contract #</th>
                <th className="p-4">Farmer</th>
                <th className="p-4">Equipment</th>
                <th className="p-4">Model</th>
                <th className="p-4">Deposit</th>
                <th className="p-4">Total (₹)</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {contracts.map((c) => (
                <tr key={c.id}>
                  <td className="p-4 font-mono text-emerald-300">
                    <span className="inline-flex items-center gap-1">
                      <FileSignature className="h-3.5 w-3.5" /> {c.contract_code} (v{c.revision_no})
                    </span>
                  </td>
                  <td className="p-4 text-white">{c.farmer_name || '—'}</td>
                  <td className="p-4 text-slate-300">{c.equipment_name || '—'}</td>
                  <td className="p-4 uppercase text-slate-400">{c.pricing_model.replace('_', ' ')}</td>
                  <td className="p-4 text-slate-300">{formatINR(c.security_deposit)}</td>
                  <td className="p-4 font-semibold text-white">{formatINR(c.total_amount)}</td>
                  <td className="p-4"><StatusBadge status={c.status} /></td>
                  <td className="p-4 text-right">
                    <select
                      value={c.status}
                      onChange={(e) => void updateStatus(c.id, e.target.value)}
                      aria-label={`Status for ${c.contract_code}`}
                      className="rounded-lg border border-white/10 bg-[#0d1424] px-2 py-1 text-[11px] text-white"
                    >
                      {CONTRACT_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Quotation / Contract">
        <form onSubmit={handleCreate} className="space-y-3">
          {error && <div className="rounded-xl bg-rose-500/10 p-2.5 text-xs text-rose-300">{error}</div>}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <select value={form.farmer_id} onChange={(e) => setForm({ ...form, farmer_id: e.target.value })} className="rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white">
              <option value="">Select Farmer</option>
              {farmers.map((f) => <option key={f.id} value={f.id}>{f.full_name}</option>)}
            </select>
            <select value={form.equipment_id} onChange={(e) => setForm({ ...form, equipment_id: e.target.value })} className="rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white">
              <option value="">Select Equipment</option>
              {equipment.map((eq) => <option key={eq.id} value={eq.id}>{eq.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Pricing Model</label>
              <select value={form.pricing_model} onChange={(e) => setForm({ ...form, pricing_model: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-2.5 py-2 text-xs text-white">
                <option value="hourly">Hourly</option>
                <option value="per_acre">Per Acre</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="custom">Custom</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Rate (₹)</label>
              <input type="number" required min="0" value={form.unit_rate} onChange={(e) => setForm({ ...form, unit_rate: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Duration</label>
              <input type="number" required min="0.5" step="0.5" value={form.duration_units} onChange={(e) => setForm({ ...form, duration_units: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Deposit (₹)</label>
              <input type="number" min="0" value={form.security_deposit} onChange={(e) => setForm({ ...form, security_deposit: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Start Date</label>
              <input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-2.5 py-2 text-xs text-white" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Return Date</label>
              <input type="date" value={form.expected_return_date} onChange={(e) => setForm({ ...form, expected_return_date: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-2.5 py-2 text-xs text-white" />
            </div>
          </div>
          <input placeholder="Delivery Location" value={form.delivery_location} onChange={(e) => setForm({ ...form, delivery_location: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
          <textarea rows={2} placeholder="Terms" value={form.terms} onChange={(e) => setForm({ ...form, terms: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
          <button type="submit" className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950">Create Contract</button>
        </form>
      </Modal>
    </div>
  )
}
