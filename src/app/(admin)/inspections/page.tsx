'use client'

import { useEffect, useState } from 'react'
import { Plus, ClipboardCheck, AlertTriangle } from 'lucide-react'
import { Equipment, Farmer } from '@/types/database'
import { formatINR } from '@/lib/utils'
import { PageHeader, Modal, EmptyState, StatusBadge } from '@/components/ui/DataUI'

interface InspectionRow {
  id: string
  inspection_code: string
  equipment_name?: string | null
  farmer_name?: string | null
  overall_result: 'PASS' | 'FAIL' | 'NEEDS_REPAIR'
  damage_description?: string | null
  damage_charge: number
  fuel_level_pct?: number | null
  inspector_name: string
  inspected_at: string
}

interface MaintenanceTaskRow {
  id: string
  task_code: string
  equipment_name?: string | null
  priority: string
  title: string
  status: string
  estimated_cost: number
}

const CHECKLIST_KEYS = ['engine', 'tyres', 'body', 'attachments', 'cleanliness', 'safety', 'accessories'] as const

export default function InspectionsPage() {
  const [inspections, setInspections] = useState<InspectionRow[]>([])
  const [tasks, setTasks] = useState<MaintenanceTaskRow[]>([])
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [farmers, setFarmers] = useState<Farmer[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    equipment_id: '',
    farmer_id: '',
    overall_result: 'PASS' as 'PASS' | 'FAIL' | 'NEEDS_REPAIR',
    inspector_name: '',
    fuel_level_pct: '80',
    damage_charge: '0',
    damage_description: '',
    farmer_acknowledged: true,
    checklist: Object.fromEntries(CHECKLIST_KEYS.map((k) => [k, 'OK'])) as Record<string, string>,
  })

  async function loadData() {
    const [iR, eR, fR] = await Promise.all([
      fetch('/api/inspections', { credentials: 'same-origin', cache: 'no-store' }),
      fetch('/api/equipment', { credentials: 'same-origin', cache: 'no-store' }),
      fetch('/api/farmers', { credentials: 'same-origin', cache: 'no-store' }),
    ])
    if (iR.ok) {
      const json = await iR.json()
      setInspections(json.data || [])
      setTasks(json.tasks || [])
    }
    if (eR.ok) setEquipment((await eR.json()).data || [])
    if (fR.ok) setFarmers((await fR.json()).data || [])
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const res = await fetch('/api/inspections', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        farmer_id: form.farmer_id || null,
        fuel_level_pct: Number(form.fuel_level_pct || 0),
        damage_charge: Number(form.damage_charge || 0),
      }),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) {
      setError(json.error || 'Could not record inspection.')
      return
    }
    setModalOpen(false)
    void loadData()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Return Quality Inspections"
        description="PASS restores availability. FAIL / NEEDS_REPAIR automatically locks the asset and generates a linked maintenance task."
        actions={
          <button
            type="button"
            onClick={() => { setError(null); setModalOpen(true) }}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"
          >
            <Plus className="h-4 w-4" /> Log Inspection
          </button>
        }
      />

      {inspections.length === 0 ? (
        <EmptyState title="No return inspections yet" description="Log an inspection when equipment returns from a rental." />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="p-4">Inspection #</th>
                <th className="p-4">Equipment</th>
                <th className="p-4">Farmer</th>
                <th className="p-4">Inspector</th>
                <th className="p-4">Damage (₹)</th>
                <th className="p-4">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {inspections.map((ri) => (
                <tr key={ri.id}>
                  <td className="p-4 font-mono text-emerald-300 inline-flex items-center gap-1.5">
                    <ClipboardCheck className="h-3.5 w-3.5" /> {ri.inspection_code}
                  </td>
                  <td className="p-4 text-white">{ri.equipment_name || '—'}</td>
                  <td className="p-4 text-slate-300">{ri.farmer_name || '—'}</td>
                  <td className="p-4 text-slate-400">{ri.inspector_name}</td>
                  <td className="p-4 text-amber-300">{formatINR(ri.damage_charge)}</td>
                  <td className="p-4"><StatusBadge status={ri.overall_result.toLowerCase()} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tasks.length > 0 && (
        <div className="glass-card rounded-2xl border border-rose-500/20 p-5 space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
            <AlertTriangle className="h-4 w-4 text-rose-400" /> Auto-Generated Maintenance Tasks ({tasks.length})
          </h2>
          <div className="divide-y divide-white/5 text-xs">
            {tasks.map((t) => (
              <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <span className="font-mono text-rose-300">{t.task_code}</span> · <span className="text-white">{t.title}</span>
                  <p className="text-[11px] text-slate-400">{t.equipment_name || 'Asset'} · Est. {formatINR(t.estimated_cost)}</p>
                </div>
                <StatusBadge status={t.status} />
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Log Return Quality Inspection">
        <form onSubmit={handleSubmit} className="space-y-3">
          {error && <div className="rounded-xl bg-rose-500/10 p-2.5 text-xs text-rose-300">{error}</div>}
          <select required value={form.equipment_id} onChange={(e) => setForm({ ...form, equipment_id: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white">
            <option value="">Select Equipment *</option>
            {equipment.map((eq) => <option key={eq.id} value={eq.id}>{eq.name} ({eq.status})</option>)}
          </select>
          <select value={form.farmer_id} onChange={(e) => setForm({ ...form, farmer_id: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white">
            <option value="">Select Farmer (optional)</option>
            {farmers.map((f) => <option key={f.id} value={f.id}>{f.full_name}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Inspector Name *</label>
              <input required placeholder="Inspector Name" value={form.inspector_name} onChange={(e) => setForm({ ...form, inspector_name: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Overall Result *</label>
              <select value={form.overall_result} onChange={(e) => setForm({ ...form, overall_result: e.target.value as 'PASS' | 'FAIL' | 'NEEDS_REPAIR' })} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white">
                <option value="PASS">PASS (Restore Available)</option>
                <option value="NEEDS_REPAIR">NEEDS_REPAIR (Auto Maintenance)</option>
                <option value="FAIL">FAIL (Critical Block + Task)</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Fuel Level %</label>
              <input type="number" min="0" max="100" value={form.fuel_level_pct} onChange={(e) => setForm({ ...form, fuel_level_pct: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Damage Charge (₹)</label>
              <input type="number" min="0" value={form.damage_charge} onChange={(e) => setForm({ ...form, damage_charge: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-white/[0.02] p-3">
            {CHECKLIST_KEYS.map((key) => (
              <label key={key} className="flex items-center justify-between gap-2 text-[11px] capitalize text-slate-300">
                <span>{key}</span>
                <select
                  value={form.checklist[key]}
                  onChange={(e) => setForm({ ...form, checklist: { ...form.checklist, [key]: e.target.value } })}
                  className="rounded-lg border border-white/10 bg-[#0d1424] px-2 py-1 text-[10px] text-white"
                >
                  <option value="OK">OK</option>
                  <option value="Fair">Fair</option>
                  <option value="Damaged">Damaged</option>
                </select>
              </label>
            ))}
          </div>
          <textarea rows={2} placeholder="Damage notes / inspection remarks" value={form.damage_description} onChange={(e) => setForm({ ...form, damage_description: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
          <button type="submit" className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950">Save Inspection</button>
        </form>
      </Modal>
    </div>
  )
}
