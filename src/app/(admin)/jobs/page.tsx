'use client'

import { useEffect, useMemo, useState } from 'react'
import { Plus, Wheat } from 'lucide-react'
import { Job, Farmer, Equipment } from '@/types/database'
import { formatINR, formatIndianDate } from '@/lib/utils'
import { PageHeader, StatusBadge, Modal, EmptyState } from '@/components/ui/DataUI'

interface StrawReaperRow {
  id: string
  farmer_id: string
  farmer_name?: string | null
  farmer_mobile?: string | null
  last_booking_date?: string | null
  follow_up_status: 'pending' | 'contacted' | 'booked' | 'declined'
  next_follow_up_date?: string | null
  outcome_notes?: string | null
}

export default function JobsPage() {
  const [tab, setTab] = useState<'jobs' | 'straw_reaper'>('jobs')
  const [jobs, setJobs] = useState<Job[]>([])
  const [followups, setFollowups] = useState<StrawReaperRow[]>([])
  const [srFilter, setSrFilter] = useState('All')
  const [farmers, setFarmers] = useState<Farmer[]>([])
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [srModalOpen, setSrModalOpen] = useState(false)
  const [form, setForm] = useState({ farmer_id: '', equipment_id: '', job_date: '', work_type: 'Ploughing', area_covered: '1', operating_hours: '2', charges: '1000' })
  const [srForm, setSrForm] = useState({ farmer_id: '', next_follow_up_date: '', outcome_notes: '' })

  async function loadData() {
    const [jR, fR, eR, sR] = await Promise.all([
      fetch('/api/jobs', { credentials: 'same-origin', cache: 'no-store' }),
      fetch('/api/farmers', { credentials: 'same-origin', cache: 'no-store' }),
      fetch('/api/equipment', { credentials: 'same-origin', cache: 'no-store' }),
      fetch('/api/straw-reaper', { credentials: 'same-origin', cache: 'no-store' }),
    ])
    if (jR.ok) setJobs((await jR.json()).data || [])
    if (fR.ok) setFarmers((await fR.json()).data || [])
    if (eR.ok) setEquipment((await eR.json()).data || [])
    if (sR.ok) setFollowups((await sR.json()).data || [])
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  const filteredFollowups = useMemo(
    () => followups.filter((f) => srFilter === 'All' || f.follow_up_status === srFilter),
    [followups, srFilter]
  )

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    const res = await fetch('/api/jobs', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        area_covered: Number(form.area_covered),
        operating_hours: Number(form.operating_hours),
        charges: Number(form.charges),
      }),
    })
    if (res.ok) {
      setModalOpen(false)
      void loadData()
    }
  }

  async function handleCreateFollowup(e: React.FormEvent) {
    e.preventDefault()
    const res = await fetch('/api/straw-reaper', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmer_id: srForm.farmer_id,
        next_follow_up_date: srForm.next_follow_up_date || null,
        outcome_notes: srForm.outcome_notes.trim() || null,
      }),
    })
    if (res.ok) {
      setSrModalOpen(false)
      setSrForm({ farmer_id: '', next_follow_up_date: '', outcome_notes: '' })
      void loadData()
    }
  }

  async function updateFollowupStatus(id: string, follow_up_status: string) {
    await fetch('/api/straw-reaper', {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, follow_up_status }),
    })
    void loadData()
  }

  async function completeJob(id: string) {
    await fetch('/api/jobs', {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: 'completed' }),
    })
    void loadData()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Jobs & Field Work"
        description="Track field jobs, operating hours, completion, and automated Straw Reaper follow-ups"
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSrModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
            >
              <Wheat className="h-3.5 w-3.5" /> Add Follow-up
            </button>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"
            >
              <Plus className="h-4 w-4" /> Log Job
            </button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('jobs')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${tab === 'jobs' ? 'bg-emerald-500 text-slate-950' : 'border border-white/10 bg-white/5 text-slate-300'}`}
          >
            Field Jobs ({jobs.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('straw_reaper')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold ${tab === 'straw_reaper' ? 'bg-amber-400 text-slate-950' : 'border border-white/10 bg-white/5 text-slate-300'}`}
          >
            <Wheat className="h-3.5 w-3.5" /> Straw Reaper Follow-Ups ({followups.length})
          </button>
        </div>

        {tab === 'straw_reaper' && (
          <select
            value={srFilter}
            onChange={(e) => setSrFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#0d1424] px-3 py-1.5 text-xs text-white"
          >
            <option value="All">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="contacted">Contacted</option>
            <option value="booked">Booked</option>
            <option value="declined">Declined</option>
          </select>
        )}
      </div>

      {tab === 'jobs' ? (
        jobs.length === 0 ? (
          <EmptyState title="No jobs yet" description="Create a field job to begin tracking. Completed Combine Harvester jobs auto-create Straw Reaper follow-ups." />
        ) : (
          <div className="glass-card rounded-2xl overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="p-4">Code</th>
                  <th className="p-4">Work</th>
                  <th className="p-4">Date</th>
                  <th className="p-4">Charges</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((j) => (
                  <tr key={j.id} className="border-b border-white/5">
                    <td className="p-4 font-mono text-emerald-300">{j.job_code}</td>
                    <td className="p-4 text-white">{j.work_type}</td>
                    <td className="p-4 text-slate-400">{formatIndianDate(j.job_date)}</td>
                    <td className="p-4 text-white">{formatINR(j.charges)}</td>
                    <td className="p-4"><StatusBadge status={j.status} /></td>
                    <td className="p-4 text-right">
                      {j.status !== 'completed' && (
                        <button type="button" onClick={() => void completeJob(j.id)} className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] text-emerald-300">
                          Complete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : filteredFollowups.length === 0 ? (
        <EmptyState title="No Straw Reaper follow-ups" description="Complete a Combine Harvester job or click 'Add Follow-up' to schedule one." />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="p-4">Farmer</th>
                <th className="p-4">Next Follow-up</th>
                <th className="p-4">Notes</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredFollowups.map((sr) => (
                <tr key={sr.id}>
                  <td className="p-4">
                    <p className="font-medium text-white">{sr.farmer_name || '—'}</p>
                    <p className="text-[11px] text-slate-400">{sr.farmer_mobile || ''}</p>
                  </td>
                  <td className="p-4 text-slate-300">{sr.next_follow_up_date ? formatIndianDate(sr.next_follow_up_date) : '—'}</td>
                  <td className="p-4 text-slate-400">{sr.outcome_notes || '—'}</td>
                  <td className="p-4"><StatusBadge status={sr.follow_up_status} /></td>
                  <td className="p-4 text-right">
                    <select
                      value={sr.follow_up_status}
                      onChange={(e) => void updateFollowupStatus(sr.id, e.target.value)}
                      className="rounded-lg border border-white/10 bg-[#0d1424] px-2 py-1 text-[11px] text-white"
                    >
                      <option value="pending">Pending</option>
                      <option value="contacted">Contacted</option>
                      <option value="booked">Booked</option>
                      <option value="declined">Declined</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Log Field Job">
        <form onSubmit={handleCreate} className="space-y-3">
          <select required value={form.farmer_id} onChange={(e) => setForm({ ...form, farmer_id: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white">
            <option value="">Select Farmer *</option>
            {farmers.map((f) => <option key={f.id} value={f.id}>{f.full_name}</option>)}
          </select>
          <select required value={form.equipment_id} onChange={(e) => setForm({ ...form, equipment_id: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white">
            <option value="">Select Equipment *</option>
            {equipment.map((eq) => <option key={eq.id} value={eq.id}>{eq.name}</option>)}
          </select>
          <input type="date" required value={form.job_date} onChange={(e) => setForm({ ...form, job_date: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
          <input required placeholder="Work Type (e.g. Combine Harvesting, Ploughing)" value={form.work_type} onChange={(e) => setForm({ ...form, work_type: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
          <button type="submit" className="w-full rounded-xl bg-emerald-500 py-2 text-xs font-semibold text-slate-950">Save</button>
        </form>
      </Modal>

      <Modal open={srModalOpen} onClose={() => setSrModalOpen(false)} title="Schedule Straw Reaper Follow-up">
        <form onSubmit={handleCreateFollowup} className="space-y-3">
          <select required value={srForm.farmer_id} onChange={(e) => setSrForm({ ...srForm, farmer_id: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white">
            <option value="">Select Farmer *</option>
            {farmers.map((f) => <option key={f.id} value={f.id}>{f.full_name}</option>)}
          </select>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">Next Follow-up Date</label>
            <input type="date" value={srForm.next_follow_up_date} onChange={(e) => setSrForm({ ...srForm, next_follow_up_date: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
          </div>
          <input placeholder="Notes" value={srForm.outcome_notes} onChange={(e) => setSrForm({ ...srForm, outcome_notes: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
          <button type="submit" className="w-full rounded-xl bg-amber-400 py-2 text-xs font-semibold text-slate-950">Save Follow-up</button>
        </form>
      </Modal>
    </div>
  )
}
