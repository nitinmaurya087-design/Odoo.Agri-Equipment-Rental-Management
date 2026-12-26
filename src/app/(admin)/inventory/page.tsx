'use client'

import { useEffect, useState } from 'react'
import { Plus, Package, AlertTriangle } from 'lucide-react'
import { formatINR } from '@/lib/utils'
import { PageHeader, Modal, EmptyState } from '@/components/ui/DataUI'

interface PartRow {
  id: string
  part_code: string
  name: string
  category: string
  compatible_equipment?: string | null
  quantity_on_hand: number
  reorder_threshold: number
  unit_cost: number
  supplier_name?: string | null
}

export default function InventoryPage() {
  const [parts, setParts] = useState<PartRow[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [moveTarget, setMoveTarget] = useState<PartRow | null>(null)
  const [moveType, setMoveType] = useState<'purchase' | 'maintenance_use' | 'adjustment' | 'return'>('purchase')
  const [moveQty, setMoveQty] = useState('1')
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    name: '',
    category: 'Filters',
    compatible_equipment: '',
    quantity_on_hand: '0',
    reorder_threshold: '5',
    unit_cost: '0',
    supplier_name: '',
  })

  async function loadData() {
    const res = await fetch('/api/parts', { credentials: 'same-origin', cache: 'no-store' })
    if (res.ok) {
      const json = await res.json()
      setParts(json.data || [])
    }
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const res = await fetch('/api/parts', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        quantity_on_hand: Number(form.quantity_on_hand || 0),
        reorder_threshold: Number(form.reorder_threshold || 5),
        unit_cost: Number(form.unit_cost || 0),
      }),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) {
      setError(json.error || 'Could not add spare part.')
      return
    }
    if (json.data) setParts((prev) => [...prev, json.data])
    setModalOpen(false)
    void loadData()
  }

  async function handleMove(e: React.FormEvent) {
    e.preventDefault()
    if (!moveTarget) return
    setError(null)
    const res = await fetch('/api/parts', {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        part_id: moveTarget.id,
        movement_type: moveType,
        quantity: Number(moveQty),
      }),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) {
      setError(json.error || 'Could not update stock.')
      return
    }
    setMoveTarget(null)
    void loadData()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Spare Parts Inventory"
        description="Track stock levels, reorder thresholds, and transactional movements with negative-inventory protection"
        actions={
          <button
            type="button"
            onClick={() => { setError(null); setModalOpen(true) }}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"
          >
            <Plus className="h-4 w-4" /> Add Spare Part
          </button>
        }
      />

      {parts.length === 0 ? (
        <EmptyState title="No spare parts yet" description="Add filters, belts, oils, and blades to track maintenance consumption." />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="p-4">Part #</th>
                <th className="p-4">Name</th>
                <th className="p-4">Category</th>
                <th className="p-4">Stock</th>
                <th className="p-4">Unit Cost</th>
                <th className="p-4 text-right">Stock Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {parts.map((p) => {
                const isLow = Number(p.quantity_on_hand) <= Number(p.reorder_threshold)
                return (
                  <tr key={p.id}>
                    <td className="p-4 font-mono text-emerald-300 inline-flex items-center gap-1.5">
                      <Package className="h-3.5 w-3.5" /> {p.part_code}
                    </td>
                    <td className="p-4 text-white">{p.name}</td>
                    <td className="p-4 text-slate-400">{p.category}</td>
                    <td className="p-4">
                      <span className={`inline-flex items-center gap-1 font-semibold ${isLow ? 'text-rose-300' : 'text-emerald-300'}`}>
                        {isLow && <AlertTriangle className="h-3.5 w-3.5" />} {p.quantity_on_hand} (min {p.reorder_threshold})
                      </span>
                    </td>
                    <td className="p-4 text-white">{formatINR(p.unit_cost)}</td>
                    <td className="p-4 text-right">
                      <button
                        type="button"
                        onClick={() => { setError(null); setMoveTarget(p); setMoveQty('1') }}
                        className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-white/10"
                      >
                        Adjust Stock
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Spare Part">
        <form onSubmit={handleCreate} className="space-y-3">
          {error && <div className="rounded-xl bg-rose-500/10 p-2.5 text-xs text-rose-300">{error}</div>}
          <input required placeholder="Part Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
          <div className="grid grid-cols-2 gap-2.5">
            <input placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
            <input placeholder="Supplier" value={form.supplier_name} onChange={(e) => setForm({ ...form, supplier_name: e.target.value })} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Opening Qty</label>
              <input type="number" min="0" value={form.quantity_on_hand} onChange={(e) => setForm({ ...form, quantity_on_hand: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Reorder Min</label>
              <input type="number" min="0" value={form.reorder_threshold} onChange={(e) => setForm({ ...form, reorder_threshold: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Unit Cost (₹)</label>
              <input type="number" min="0" value={form.unit_cost} onChange={(e) => setForm({ ...form, unit_cost: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
            </div>
          </div>
          <button type="submit" className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950">Save Part</button>
        </form>
      </Modal>

      <Modal open={!!moveTarget} onClose={() => setMoveTarget(null)} title={`Stock Movement — ${moveTarget?.name || ''}`}>
        <form onSubmit={handleMove} className="space-y-3">
          {error && <div className="rounded-xl bg-rose-500/10 p-2.5 text-xs text-rose-300">{error}</div>}
          <select value={moveType} onChange={(e) => setMoveType(e.target.value as 'purchase' | 'maintenance_use' | 'adjustment' | 'return')} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white">
            <option value="purchase">Purchase (+ stock)</option>
            <option value="maintenance_use">Maintenance Use (- stock)</option>
            <option value="return">Return (+ stock)</option>
            <option value="adjustment">Adjustment (+/-)</option>
          </select>
          <input type="number" required value={moveQty} onChange={(e) => setMoveQty(e.target.value)} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
          <button type="submit" className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950">Record Movement</button>
        </form>
      </Modal>
    </div>
  )
}
