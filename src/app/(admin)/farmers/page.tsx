'use client'

import { useEffect, useState } from 'react'
import { Plus, Search, Trash2, Phone, MapPin } from 'lucide-react'
import { Farmer, Village } from '@/types/database'
import { PageHeader, Modal, EmptyState, ConfirmDialog } from '@/components/ui/DataUI'

export default function FarmersPage() {
  const [farmers, setFarmers] = useState<Farmer[]>([])
  const [villages, setVillages] = useState<Village[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Farmer | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({ full_name: '', mobile: '', village_id: '', district: '', address: '' })

  async function loadData() {
    setLoading(true)
    const [fRes, vRes] = await Promise.all([fetch('/api/farmers'), fetch('/api/villages')])
    if (fRes.ok) setFarmers((await fRes.json()).data || [])
    if (vRes.ok) setVillages((await vRes.json()).data || [])
    setLoading(false)
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    const res = await fetch('/api/farmers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, village_id: form.village_id || null }),
    })
    setSaving(false)
    if (!res.ok) {
      setError((await res.json().catch(() => ({}))).error || 'Failed to save farmer')
      return
    }
    setModalOpen(false)
    setForm({ full_name: '', mobile: '', village_id: '', district: '', address: '' })
    void loadData()
  }

  async function handleArchive() {
    if (!deleteTarget) return
    setSaving(true)
    await fetch(`/api/farmers?id=${deleteTarget.id}`, { method: 'DELETE' })
    setSaving(false)
    setDeleteTarget(null)
    void loadData()
  }

  const filtered = farmers.filter(
    (f) => f.full_name.toLowerCase().includes(search.toLowerCase()) || f.mobile.includes(search)
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Farmers"
        description="Manage farmer profiles, contact details, and village associations"
        actions={<button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"><Plus className="h-4 w-4" /> Register Farmer</button>}
      />
      <div className="glass-card rounded-2xl p-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or mobile..." className="w-full rounded-xl border border-white/10 bg-white/5 py-2 pl-9 pr-3 text-xs text-white" />
        </div>
      </div>
      {loading ? (
        <div className="glass-card rounded-2xl p-8 text-center text-xs text-slate-400">Loading farmers...</div>
      ) : filtered.length === 0 ? (
        <EmptyState title="No farmers found" description="Register your first farmer to begin." />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead><tr className="border-b border-white/10 text-slate-400"><th className="p-4">Code</th><th className="p-4">Name</th><th className="p-4">Mobile</th><th className="p-4">Village</th><th className="p-4 text-right">Action</th></tr></thead>
            <tbody className="divide-y divide-white/5">
              {filtered.map((f) => (
                <tr key={f.id}>
                  <td className="p-4 font-mono text-emerald-300">{f.farmer_code}</td>
                  <td className="p-4 font-medium text-white">{f.full_name}</td>
                  <td className="p-4 text-slate-300"><span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" />{f.mobile}</span></td>
                  <td className="p-4 text-slate-300"><span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{(f as Farmer & { village_name?: string }).village_name || '—'}</span></td>
                  <td className="p-4 text-right"><button onClick={() => setDeleteTarget(f)} className="rounded-lg bg-rose-500/10 p-1.5 text-rose-300"><Trash2 className="h-3.5 w-3.5" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Register Farmer">
        <form onSubmit={handleSave} className="space-y-3">
          {error && <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">{error}</div>}
          <input required placeholder="Full Name *" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
          <input required placeholder="Mobile *" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
          <select value={form.village_id} onChange={(e) => setForm({ ...form, village_id: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white">
            <option value="">Select Village</option>
            {villages.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
          <input placeholder="District" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
          <button type="submit" disabled={saving} className="w-full rounded-xl bg-emerald-500 py-2 text-xs font-semibold text-slate-950">{saving ? 'Saving...' : 'Save Farmer'}</button>
        </form>
      </Modal>
      <ConfirmDialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleArchive} loading={saving} title="Archive Farmer" description={`Archive ${deleteTarget?.full_name}?`} />
    </div>
  )
}
