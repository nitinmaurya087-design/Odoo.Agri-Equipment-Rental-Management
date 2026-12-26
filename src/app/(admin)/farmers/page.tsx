'use client'

import { useEffect, useMemo, useState } from 'react'
import { Plus, Search, Trash2, Phone, MapPin, Pencil } from 'lucide-react'
import { Farmer, Village } from '@/types/database'
import {
  FARMER_CATEGORIES,
  applyFarmerCategoryToNotes,
  extractFarmerCategory,
  stripFarmerCategory,
} from '@/lib/farmer-categories'
import { PageHeader, Modal, EmptyState, ConfirmDialog } from '@/components/ui/DataUI'

export default function FarmersPage() {
  const [farmers, setFarmers] = useState<Farmer[]>([])
  const [villages, setVillages] = useState<Village[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [villageFilter, setVillageFilter] = useState('All')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Farmer | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Farmer | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    full_name: '',
    mobile: '',
    category: 'Small / Marginal',
    village_id: '',
    district: '',
    address: '',
    notes: '',
  })

  async function loadData() {
    setLoading(true)
    const [fRes, vRes] = await Promise.all([
      fetch('/api/farmers', { credentials: 'same-origin', cache: 'no-store' }),
      fetch('/api/villages', { credentials: 'same-origin', cache: 'no-store' }),
    ])
    if (fRes.ok) setFarmers((await fRes.json()).data || [])
    if (vRes.ok) setVillages((await vRes.json()).data || [])
    setLoading(false)
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  function openCreate() {
    setEditing(null)
    setError(null)
    setForm({
      full_name: '',
      mobile: '',
      category: 'Small / Marginal',
      village_id: '',
      district: '',
      address: '',
      notes: '',
    })
    setModalOpen(true)
  }

  function openEdit(farmer: Farmer) {
    setEditing(farmer)
    setError(null)
    setForm({
      full_name: farmer.full_name,
      mobile: farmer.mobile,
      category: extractFarmerCategory(farmer.notes) === 'General' ? 'Small / Marginal' : extractFarmerCategory(farmer.notes),
      village_id: farmer.village_id || '',
      district: farmer.district || '',
      address: farmer.address || '',
      notes: stripFarmerCategory(farmer.notes),
    })
    setModalOpen(true)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    const packedNotes = applyFarmerCategoryToNotes(form.category, form.notes)
    const res = await fetch('/api/farmers', {
      method: editing ? 'PATCH' : 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(
        editing
          ? {
              id: editing.id,
              full_name: form.full_name.trim(),
              mobile: form.mobile.trim(),
              district: form.district.trim() || null,
              address: form.address.trim() || null,
              notes: packedNotes,
            }
          : {
              full_name: form.full_name.trim(),
              mobile: form.mobile.trim(),
              village_id: form.village_id || null,
              district: form.district.trim() || null,
              address: form.address.trim() || null,
              notes: packedNotes,
            }
      ),
    })
    setSaving(false)
    if (!res.ok) {
      setError((await res.json().catch(() => ({}))).error || 'Failed to save farmer')
      return
    }
    setModalOpen(false)
    setEditing(null)
    void loadData()
  }

  async function handleArchive() {
    if (!deleteTarget) return
    setSaving(true)
    await fetch(`/api/farmers?id=${deleteTarget.id}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    })
    setSaving(false)
    setDeleteTarget(null)
    void loadData()
  }

  const activeCategories = useMemo(
    () => new Set(farmers.map((f) => extractFarmerCategory(f.notes))).size,
    [farmers]
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return farmers.filter((f) => {
      const cat = extractFarmerCategory(f.notes)
      const okCat = categoryFilter === 'All' || cat === categoryFilter
      const okVillage = villageFilter === 'All' || f.village_id === villageFilter
      const okQuery =
        !q ||
        f.full_name.toLowerCase().includes(q) ||
        f.mobile.includes(q) ||
        (f.farmer_code || '').toLowerCase().includes(q) ||
        cat.toLowerCase().includes(q)
      return okCat && okVillage && okQuery
    })
  }, [farmers, search, categoryFilter, villageFilter])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Farmers CRM"
        description="Manage farmer profiles, categories (Small/Medium/Large/Organic/Dairy/FPO), contact details, and villages"
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition"
          >
            <Plus className="h-4 w-4" /> Register Farmer
          </button>
        }
      />

      {/* CRM Summary Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="glass-card rounded-2xl border border-white/10 p-4">
          <p className="text-[11px] text-slate-400">Total Farmers</p>
          <p className="mt-1 text-xl font-bold text-white">{farmers.length}</p>
        </div>
        <div className="glass-card rounded-2xl border border-white/10 p-4">
          <p className="text-[11px] text-slate-400">Active Categories</p>
          <p className="mt-1 text-xl font-bold text-emerald-300">{activeCategories}</p>
        </div>
        <div className="glass-card rounded-2xl border border-white/10 p-4">
          <p className="text-[11px] text-slate-400">Villages Available</p>
          <p className="mt-1 text-xl font-bold text-sky-300">{villages.length}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card rounded-2xl p-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, code, mobile, or category..."
            className="w-full rounded-xl border border-white/10 bg-white/5 py-2 pl-9 pr-3 text-xs text-white"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
        >
          <option value="All">All Categories / सभी श्रेणियाँ</option>
          {FARMER_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.labelEn} ({c.labelHi})
            </option>
          ))}
        </select>
        {villages.length > 0 && (
          <select
            value={villageFilter}
            onChange={(e) => setVillageFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
          >
            <option value="All">All Villages</option>
            {villages.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {loading ? (
        <div className="glass-card rounded-2xl p-8 text-center text-xs text-slate-400">Loading farmers...</div>
      ) : filtered.length === 0 ? (
        <EmptyState title="No farmers found" description="Register your first farmer to appear in Bookings and Billing dropdowns." />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="p-4">Code</th>
                <th className="p-4">Name</th>
                <th className="p-4">Category</th>
                <th className="p-4">Mobile</th>
                <th className="p-4">Village / District</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.map((f) => {
                const cat = extractFarmerCategory(f.notes)
                return (
                  <tr key={f.id}>
                    <td className="p-4 font-mono text-emerald-300">{f.farmer_code}</td>
                    <td className="p-4 font-medium text-white">{f.full_name}</td>
                    <td className="p-4">
                      <span className="inline-flex rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-200">
                        {cat}
                      </span>
                    </td>
                    <td className="p-4 text-slate-300">
                      <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" />{f.mobile}</span>
                    </td>
                    <td className="p-4 text-slate-300">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {(f as Farmer & { village_name?: string }).village_name || f.district || '—'}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(f)}
                          className="rounded-lg bg-sky-500/10 p-1.5 text-sky-300 hover:bg-sky-500/20"
                          title="Edit farmer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(f)}
                          className="rounded-lg bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20"
                          title="Archive farmer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Farmer' : 'Register Farmer'}>
        <form onSubmit={handleSave} className="space-y-3">
          {error && <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">{error}</div>}
          <input required placeholder="Full Name *" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
          <input required placeholder="Mobile *" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">Farmer Category / किसान श्रेणी</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
            >
              {FARMER_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.labelEn} ({c.labelHi})
                </option>
              ))}
            </select>
          </div>
          {!editing && (
            <select value={form.village_id} onChange={(e) => setForm({ ...form, village_id: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white">
              <option value="">Select Village</option>
              {villages.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          )}
          <input placeholder="District" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
          <input placeholder="Address / Landmark" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
          <input placeholder="Notes (crop, land area, etc.)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
          <button type="submit" disabled={saving} className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950">
            {saving ? 'Saving...' : editing ? 'Update Farmer' : 'Save Farmer'}
          </button>
        </form>
      </Modal>
      <ConfirmDialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleArchive} loading={saving} title="Archive Farmer" description={`Archive ${deleteTarget?.full_name}?`} />
    </div>
  )
}
