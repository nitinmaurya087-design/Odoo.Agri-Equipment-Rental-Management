'use client'

import { useEffect, useMemo, useState } from 'react'
import { Plus, Search, PhoneCall, MessageSquare, Clock } from 'lucide-react'
import { CRM_STAGES } from '@/lib/erp-rules'
import { formatINR } from '@/lib/utils'
import { PageHeader, Modal, EmptyState, StatusBadge } from '@/components/ui/DataUI'

interface LeadRow {
  id: string
  lead_code: string
  farmer_name: string
  phone: string
  village?: string | null
  crop?: string | null
  land_area_acres?: number | null
  equipment_needed?: string | null
  expected_date?: string | null
  source: string
  stage: string
  priority: string
  estimated_value: number
  assigned_to?: string | null
  next_follow_up_at?: string | null
  notes?: string | null
  updated_at: string
}

interface ActivityRow {
  id: string
  lead_id: string
  activity_type: string
  summary: string
  created_at: string
}

export default function CrmPipelinePage() {
  const [leads, setLeads] = useState<LeadRow[]>([])
  const [activities, setActivities] = useState<ActivityRow[]>([])
  const [search, setSearch] = useState('')
  const [stageFilter, setStageFilter] = useState('All')
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedLead, setSelectedLead] = useState<LeadRow | null>(null)
  const [noteText, setNoteText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    farmer_name: '',
    phone: '',
    village: '',
    crop: '',
    land_area_acres: '',
    equipment_needed: 'Tractor',
    source: 'manual',
    priority: 'medium',
    estimated_value: '0',
    assigned_to: '',
    notes: '',
  })

  async function loadData() {
    const res = await fetch('/api/crm/leads', { credentials: 'same-origin', cache: 'no-store' })
    if (res.ok) {
      const json = await res.json()
      setLeads(json.data || [])
      setActivities(json.activities || [])
    }
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return leads.filter((l) => {
      const okStage = stageFilter === 'All' || l.stage === stageFilter
      const okQ =
        !q ||
        l.lead_code.toLowerCase().includes(q) ||
        l.farmer_name.toLowerCase().includes(q) ||
        l.phone.includes(q) ||
        (l.village || '').toLowerCase().includes(q)
      return okStage && okQ
    })
  }, [leads, search, stageFilter])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const res = await fetch('/api/crm/leads', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        land_area_acres: form.land_area_acres ? Number(form.land_area_acres) : null,
        estimated_value: Number(form.estimated_value || 0),
      }),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) {
      setError(json.error || 'Could not create lead.')
      return
    }
    if (json.data) setLeads((prev) => [json.data, ...prev])
    setModalOpen(false)
    setForm({
      farmer_name: '',
      phone: '',
      village: '',
      crop: '',
      land_area_acres: '',
      equipment_needed: 'Tractor',
      source: 'manual',
      priority: 'medium',
      estimated_value: '0',
      assigned_to: '',
      notes: '',
    })
    void loadData()
  }

  async function updateStage(id: string, stage: string) {
    const res = await fetch('/api/crm/leads', {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, stage }),
    })
    if (res.ok) void loadData()
  }

  async function addActivity(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedLead || !noteText.trim()) return
    const res = await fetch('/api/crm/leads', {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: selectedLead.id, activity_note: noteText.trim(), activity_type: 'follow_up' }),
    })
    if (res.ok) {
      setNoteText('')
      void loadData()
    }
  }

  const pipelineValue = leads
    .filter((l) => l.stage !== 'lost')
    .reduce((sum, l) => sum + Number(l.estimated_value || 0), 0)

  return (
    <div className="space-y-6">
      <PageHeader
        title="CRM Pipeline"
        description="Lead → Inquiry → Qualification → Opportunity → Quotation → Approval → Contract → Won/Lost with duplicate detection & audit timeline"
        actions={
          <button
            type="button"
            onClick={() => {
              setError(null)
              setModalOpen(true)
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
          >
            <Plus className="h-4 w-4" /> New Lead
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="glass-card rounded-2xl border border-white/10 p-4">
          <p className="text-[11px] text-slate-400">Total Leads</p>
          <p className="mt-1 text-xl font-bold text-white">{leads.length}</p>
        </div>
        <div className="glass-card rounded-2xl border border-white/10 p-4">
          <p className="text-[11px] text-slate-400">Pipeline Value</p>
          <p className="mt-1 text-xl font-bold text-emerald-300">{formatINR(pipelineValue)}</p>
        </div>
        <div className="glass-card rounded-2xl border border-white/10 p-4">
          <p className="text-[11px] text-slate-400">Quotations / Active</p>
          <p className="mt-1 text-xl font-bold text-sky-300">
            {leads.filter((l) => ['quotation', 'approved', 'contracted'].includes(l.stage)).length}
          </p>
        </div>
        <div className="glass-card rounded-2xl border border-white/10 p-4">
          <p className="text-[11px] text-slate-400">Won</p>
          <p className="mt-1 text-xl font-bold text-amber-300">{leads.filter((l) => l.stage === 'won').length}</p>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search lead code, farmer, phone, village..."
            className="w-full rounded-xl border border-white/10 bg-white/5 py-2 pl-9 pr-3 text-xs text-white"
          />
        </div>
        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
        >
          <option value="All">All Stages</option>
          {CRM_STAGES.map((s) => (
            <option key={s} value={s}>{s.toUpperCase()}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No leads yet" description="Add your first rental inquiry or lead to start tracking the CRM pipeline." />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="p-4">Lead</th>
                <th className="p-4">Farmer &amp; Contact</th>
                <th className="p-4">Requirement</th>
                <th className="p-4">Source</th>
                <th className="p-4">Est. Value</th>
                <th className="p-4">Stage</th>
                <th className="p-4 text-right">Timeline</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.map((l) => (
                <tr key={l.id} className="hover:bg-white/[0.02]">
                  <td className="p-4 font-mono text-emerald-300">{l.lead_code}</td>
                  <td className="p-4">
                    <p className="font-medium text-white">{l.farmer_name}</p>
                    <p className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                      <PhoneCall className="h-3 w-3" /> {l.phone} {l.village ? `· ${l.village}` : ''}
                    </p>
                  </td>
                  <td className="p-4 text-slate-300">
                    {l.equipment_needed || '—'} {l.crop ? `· ${l.crop}` : ''}
                  </td>
                  <td className="p-4">
                    <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] uppercase text-slate-300">
                      {l.source.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="p-4 font-semibold text-white">{formatINR(l.estimated_value)}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={l.stage} />
                      <select
                        value={l.stage}
                        onChange={(e) => void updateStage(l.id, e.target.value)}
                        aria-label={`Stage for ${l.lead_code}`}
                        className="rounded-lg border border-white/10 bg-[#0d1424] px-2 py-1 text-[11px] text-white"
                      >
                        {CRM_STAGES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </td>
                  <td className="p-4 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedLead(l)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-white/10"
                    >
                      <MessageSquare className="h-3 w-3 text-emerald-400" /> Activity
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create CRM Lead">
        <form onSubmit={handleCreate} className="space-y-3">
          {error && <div className="rounded-xl bg-rose-500/10 p-2.5 text-xs text-rose-300">{error}</div>}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <input required placeholder="Farmer Name *" value={form.farmer_name} onChange={(e) => setForm({ ...form, farmer_name: e.target.value })} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
            <input required placeholder="Phone *" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <input placeholder="Village" value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
            <input placeholder="Crop" value={form.crop} onChange={(e) => setForm({ ...form, crop: e.target.value })} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
            <input type="number" step="0.1" placeholder="Land (acres)" value={form.land_area_acres} onChange={(e) => setForm({ ...form, land_area_acres: e.target.value })} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} className="rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white">
              <option value="manual">Manual Entry</option>
              <option value="website">Website Form</option>
              <option value="phone">Phone Call</option>
              <option value="missed_call">Missed Call</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="referral">Farmer Referral</option>
            </select>
            <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white">
              <option value="low">Low Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="high">High Priority</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <input placeholder="Equipment needed" value={form.equipment_needed} onChange={(e) => setForm({ ...form, equipment_needed: e.target.value })} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
            <input type="number" min="0" placeholder="Estimated Value (₹)" value={form.estimated_value} onChange={(e) => setForm({ ...form, estimated_value: e.target.value })} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
          </div>
          <input placeholder="Assigned Staff (optional)" value={form.assigned_to} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
          <textarea rows={2} placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
          <button type="submit" className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950">Save Lead</button>
        </form>
      </Modal>

      <Modal open={!!selectedLead} onClose={() => setSelectedLead(null)} title={`Activity Timeline — ${selectedLead?.lead_code || ''}`}>
        <div className="space-y-3">
          <form onSubmit={addActivity} className="flex gap-2">
            <input value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Log follow-up note..." className="flex-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
            <button type="submit" className="rounded-xl bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950">Add</button>
          </form>
          <ul className="max-h-64 space-y-2 overflow-y-auto">
            {activities
              .filter((a) => a.lead_id === selectedLead?.id)
              .map((a) => (
                <li key={a.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs">
                  <p className="text-white">{a.summary}</p>
                  <p className="mt-1 inline-flex items-center gap-1 text-[10px] text-slate-400">
                    <Clock className="h-3 w-3" /> {new Date(a.created_at).toLocaleString('en-IN')} · {a.activity_type}
                  </p>
                </li>
              ))}
          </ul>
        </div>
      </Modal>
    </div>
  )
}
