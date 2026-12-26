'use client'

import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Job, Farmer, Equipment, Operator } from '@/types/database'
import { formatINR, formatIndianDate, generateCode } from '@/lib/utils'
import { PageHeader, StatusBadge, Modal, EmptyState } from '@/components/ui/DataUI'

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([])
  const [farmers, setFarmers] = useState<Farmer[]>([])
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [operators, setOperators] = useState<Operator[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)

  const [form, setForm] = useState({
    farmer_id: '',
    equipment_id: '',
    operator_id: '',
    work_type: 'Ploughing',
    job_date: '',
    area_covered: '1',
    operating_hours: '2',
    charges: '1500',
  })

  async function loadData() {
    setLoading(true)
    const supabase = createClient()
    const [jRes, fRes, eRes, oRes] = await Promise.all([
      supabase
        .from('jobs')
        .select('*, farmer:farmers(full_name), equipment:equipment(name), operator:operators(full_name)')
        .order('job_date', { ascending: false }),
      supabase.from('farmers').select('id, full_name').eq('is_archived', false),
      supabase.from('equipment').select('id, name').eq('is_archived', false),
      supabase.from('operators').select('id, full_name').eq('is_archived', false),
    ])
    setJobs((jRes.data as Job[]) || [])
    setFarmers((fRes.data as Farmer[]) || [])
    setEquipment((eRes.data as Equipment[]) || [])
    setOperators((oRes.data as Operator[]) || [])
    setLoading(false)
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    const supabase = createClient()
    const { error } = await supabase.from('jobs').insert({
      job_code: generateCode('JOB'),
      farmer_id: form.farmer_id,
      equipment_id: form.equipment_id,
      operator_id: form.operator_id || null,
      work_type: form.work_type,
      job_date: form.job_date,
      area_covered: Number(form.area_covered),
      operating_hours: Number(form.operating_hours),
      charges: Number(form.charges),
      status: 'scheduled',
    })
    if (!error) {
      setModalOpen(false)
      loadData()
    }
  }

  async function markComplete(id: string) {
    const supabase = createClient()
    await supabase.from('jobs').update({ status: 'completed' }).eq('id', id)
    loadData()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Jobs & Field Work"
        description="Track actual agricultural work performed, area covered, and operating hours"
        actions={
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950"
          >
            <Plus className="h-4 w-4" />
            Log Field Job
          </button>
        }
      />

      {loading ? (
        <div className="glass-card rounded-2xl p-8 text-center text-xs text-slate-400">
          Loading jobs...
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          title="No field jobs logged"
          description="Create a field job to track work progress, hours, and charges."
        />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="p-4 font-medium">Code</th>
                <th className="p-4 font-medium">Work Type</th>
                <th className="p-4 font-medium">Farmer</th>
                <th className="p-4 font-medium">Equipment</th>
                <th className="p-4 font-medium">Date</th>
                <th className="p-4 font-medium">Area / Hrs</th>
                <th className="p-4 font-medium">Charges</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {jobs.map((j) => (
                <tr key={j.id} className="hover:bg-white/5">
                  <td className="p-4 font-mono text-emerald-300">{j.job_code}</td>
                  <td className="p-4 font-medium text-white">{j.work_type}</td>
                  <td className="p-4 text-slate-300">{j.farmer?.full_name || '—'}</td>
                  <td className="p-4 text-slate-300">{j.equipment?.name || '—'}</td>
                  <td className="p-4 text-slate-400">{formatIndianDate(j.job_date)}</td>
                  <td className="p-4 text-slate-300">
                    {j.area_covered} ac • {j.operating_hours} hrs
                  </td>
                  <td className="p-4 font-medium text-white">{formatINR(j.charges)}</td>
                  <td className="p-4">
                    <StatusBadge status={j.status} />
                  </td>
                  <td className="p-4 text-right">
                    {j.status !== 'completed' && (
                      <button
                        onClick={() => markComplete(j.id)}
                        className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/25"
                      >
                        Complete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Log Field Job">
        <form onSubmit={handleCreate} className="space-y-3">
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
              required
              value={form.equipment_id}
              onChange={(e) => setForm({ ...form, equipment_id: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
            >
              <option value="">Select Equipment *</option>
              {equipment.map((eq) => (
                <option key={eq.id} value={eq.id}>
                  {eq.name}
                </option>
              ))}
            </select>
            <select
              value={form.operator_id}
              onChange={(e) => setForm({ ...form, operator_id: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
            >
              <option value="">Select Operator</option>
              {operators.map((op) => (
                <option key={op.id} value={op.id}>
                  {op.full_name}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Work Type (e.g. Ploughing, Harvesting)"
              value={form.work_type}
              onChange={(e) => setForm({ ...form, work_type: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <input
              type="date"
              required
              value={form.job_date}
              onChange={(e) => setForm({ ...form, job_date: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <input
              type="number"
              step="0.1"
              placeholder="Charges (₹)"
              value={form.charges}
              onChange={(e) => setForm({ ...form, charges: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950"
          >
            Save Job
          </button>
        </form>
      </Modal>
    </div>
  )
}
