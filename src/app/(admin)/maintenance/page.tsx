'use client'

import { useEffect, useState } from 'react'
import { Plus, AlertTriangle } from 'lucide-react'
import { MaintenanceRecord, BreakdownReport, Equipment } from '@/types/database'
import { formatINR } from '@/lib/utils'
import { PageHeader, StatusBadge, Modal } from '@/components/ui/DataUI'

export default function MaintenancePage() {
  const [records, setRecords] = useState<MaintenanceRecord[]>([])
  const [breakdowns, setBreakdowns] = useState<BreakdownReport[]>([])
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({ kind: 'maintenance' as 'maintenance' | 'breakdown', equipment_id: '', service_type: 'Routine Service', labour_cost: '500', issue_description: '' })

  async function loadData() {
    const [mR, eR] = await Promise.all([fetch('/api/maintenance'), fetch('/api/equipment')])
    if (mR.ok) { const j = await mR.json(); setRecords(j.maintenance || []); setBreakdowns(j.breakdowns || []) }
    if (eR.ok) setEquipment((await eR.json()).data || [])
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    await fetch('/api/maintenance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, labour_cost: Number(form.labour_cost) }) })
    setModalOpen(false)
    void loadData()
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Maintenance & Inventory" description="Track machine service schedules, breakdowns, and repair costs" actions={<button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"><Plus className="h-4 w-4" />Log Record</button>} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="glass-card rounded-2xl p-5"><h2 className="text-sm font-semibold text-white mb-3"><AlertTriangle className="inline h-4 w-4 mr-1 text-rose-400" />Breakdowns ({breakdowns.length})</h2>{breakdowns.map((b) => <div key={b.id} className="py-2 border-b border-white/5 text-xs flex justify-between"><span className="text-white">{b.issue_description}</span><StatusBadge status={b.repair_status} /></div>)}</div>
        <div className="glass-card rounded-2xl p-5"><h2 className="text-sm font-semibold text-white mb-3">Service History ({records.length})</h2>{records.map((m) => <div key={m.id} className="py-2 border-b border-white/5 text-xs flex justify-between"><span className="text-white">{m.service_type}</span><span className="text-amber-300">{formatINR(m.total_cost)}</span></div>)}</div>
      </div>
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Log Maintenance / Breakdown"><form onSubmit={handleSave} className="space-y-3"><select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as 'maintenance' | 'breakdown' })} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"><option value="maintenance">Maintenance Service</option><option value="breakdown">Breakdown Report</option></select><select required value={form.equipment_id} onChange={(e) => setForm({ ...form, equipment_id: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"><option value="">Select Equipment *</option>{equipment.map((eq) => <option key={eq.id} value={eq.id}>{eq.name}</option>)}</select><input placeholder={form.kind === 'breakdown' ? 'Issue description' : 'Service type'} value={form.kind === 'breakdown' ? form.issue_description : form.service_type} onChange={(e) => setForm({ ...form, [form.kind === 'breakdown' ? 'issue_description' : 'service_type']: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><button type="submit" className="w-full rounded-xl bg-emerald-500 py-2 text-xs font-semibold text-slate-950">Save</button></form></Modal>
    </div>
  )
}
