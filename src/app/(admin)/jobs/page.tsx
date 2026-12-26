'use client'

import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { Job, Farmer, Equipment } from '@/types/database'
import { formatINR, formatIndianDate } from '@/lib/utils'
import { PageHeader, StatusBadge, Modal, EmptyState } from '@/components/ui/DataUI'

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([])
  const [farmers, setFarmers] = useState<Farmer[]>([])
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({ farmer_id: '', equipment_id: '', job_date: '', work_type: 'Ploughing', area_covered: '1', operating_hours: '2', charges: '1000' })

  async function loadData() {
    const [jR, fR, eR] = await Promise.all([fetch('/api/jobs'), fetch('/api/farmers'), fetch('/api/equipment')])
    if (jR.ok) setJobs((await jR.json()).data || [])
    if (fR.ok) setFarmers((await fR.json()).data || [])
    if (eR.ok) setEquipment((await eR.json()).data || [])
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    await fetch('/api/jobs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, area_covered: Number(form.area_covered), operating_hours: Number(form.operating_hours), charges: Number(form.charges) }) })
    setModalOpen(false)
    void loadData()
  }

  async function completeJob(id: string) {
    await fetch('/api/jobs', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status: 'completed' }) })
    void loadData()
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Jobs & Field Work" description="Track field jobs, operating hours, and completion" actions={<button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"><Plus className="h-4 w-4" />Log Job</button>} />
      {jobs.length === 0 ? <EmptyState title="No jobs yet" description="Create a field job to begin tracking." /> : (
        <div className="glass-card rounded-2xl overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr className="border-b border-white/10 text-slate-400"><th className="p-4">Code</th><th className="p-4">Work</th><th className="p-4">Date</th><th className="p-4">Charges</th><th className="p-4">Status</th><th className="p-4 text-right">Action</th></tr></thead><tbody>{jobs.map((j) => <tr key={j.id} className="border-b border-white/5"><td className="p-4 font-mono text-emerald-300">{j.job_code}</td><td className="p-4 text-white">{j.work_type}</td><td className="p-4 text-slate-400">{formatIndianDate(j.job_date)}</td><td className="p-4 text-white">{formatINR(j.charges)}</td><td className="p-4"><StatusBadge status={j.status} /></td><td className="p-4 text-right">{j.status !== 'completed' && <button onClick={() => completeJob(j.id)} className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] text-emerald-300">Complete</button>}</td></tr>)}</tbody></table></div>
      )}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Log Field Job"><form onSubmit={handleCreate} className="space-y-3"><select required value={form.farmer_id} onChange={(e) => setForm({ ...form, farmer_id: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"><option value="">Select Farmer *</option>{farmers.map((f) => <option key={f.id} value={f.id}>{f.full_name}</option>)}</select><select required value={form.equipment_id} onChange={(e) => setForm({ ...form, equipment_id: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"><option value="">Select Equipment *</option>{equipment.map((eq) => <option key={eq.id} value={eq.id}>{eq.name}</option>)}</select><input type="date" required value={form.job_date} onChange={(e) => setForm({ ...form, job_date: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><input required placeholder="Work Type" value={form.work_type} onChange={(e) => setForm({ ...form, work_type: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><button type="submit" className="w-full rounded-xl bg-emerald-500 py-2 text-xs font-semibold text-slate-950">Save</button></form></Modal>
    </div>
  )
}
