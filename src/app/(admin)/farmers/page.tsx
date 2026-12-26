'use client'

import { useEffect, useState } from 'react'
import { Plus, Search, Trash2, Edit2, Phone, MapPin } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Farmer, Village } from '@/types/database'
import { generateCode } from '@/lib/utils'
import { PageHeader, Modal, EmptyState, ConfirmDialog } from '@/components/ui/DataUI'

export default function FarmersPage() {
  const [farmers, setFarmers] = useState<Farmer[]>([])
  const [villages, setVillages] = useState<Village[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Farmer | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Farmer | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState({
    full_name: '',
    mobile: '',
    alternate_mobile: '',
    village_id: '',
    district: '',
    state: 'Maharashtra',
    address: '',
    id_type: 'Aadhaar',
    id_number: '',
    notes: '',
  })

  async function loadData() {
    setLoading(true)
    const supabase = createClient()
    const [fRes, vRes] = await Promise.all([
      supabase
        .from('farmers')
        .select('*, village:villages(id, name, district)')
        .eq('is_archived', false)
        .order('created_at', { ascending: false }),
      supabase.from('villages').select('*').eq('is_archived', false).order('name'),
    ])
    setFarmers((fRes.data as Farmer[]) || [])
    setVillages((vRes.data as Village[]) || [])
    setLoading(false)
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  function openCreate() {
    setEditing(null)
    setForm({
      full_name: '',
      mobile: '',
      alternate_mobile: '',
      village_id: '',
      district: '',
      state: 'Maharashtra',
      address: '',
      id_type: 'Aadhaar',
      id_number: '',
      notes: '',
    })
    setError(null)
    setModalOpen(true)
  }

  function openEdit(farmer: Farmer) {
    setEditing(farmer)
    setForm({
      full_name: farmer.full_name,
      mobile: farmer.mobile,
      alternate_mobile: farmer.alternate_mobile || '',
      village_id: farmer.village_id || '',
      district: farmer.district || '',
      state: farmer.state || 'Maharashtra',
      address: farmer.address || '',
      id_type: farmer.id_type || 'Aadhaar',
      id_number: farmer.id_number || '',
      notes: farmer.notes || '',
    })
    setError(null)
    setModalOpen(true)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    const supabase = createClient()

    const payload = {
      full_name: form.full_name.trim(),
      mobile: form.mobile.trim(),
      alternate_mobile: form.alternate_mobile.trim() || null,
      village_id: form.village_id || null,
      district: form.district.trim() || null,
      state: form.state.trim() || 'Maharashtra',
      address: form.address.trim() || null,
      id_type: form.id_type || null,
      id_number: form.id_number.trim() || null,
      notes: form.notes.trim() || null,
    }

    const res = editing
      ? await supabase.from('farmers').update(payload).eq('id', editing.id)
      : await supabase.from('farmers').insert({ ...payload, farmer_code: generateCode('FRM') })

    setSaving(false)
    if (res.error) {
      setError(res.error.message)
      return
    }
    setModalOpen(false)
    loadData()
  }

  async function handleArchive() {
    if (!deleteTarget) return
    setSaving(true)
    const supabase = createClient()
    await supabase.from('farmers').update({ is_archived: true }).eq('id', deleteTarget.id)
    setSaving(false)
    setDeleteTarget(null)
    loadData()
  }

  const filtered = farmers.filter(
    (f) =>
      f.full_name.toLowerCase().includes(search.toLowerCase()) ||
      f.mobile.includes(search) ||
      f.farmer_code.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Farmers"
        description="Manage farmer profiles, contact details, and village associations"
        actions={
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 hover:opacity-95"
          >
            <Plus className="h-4 w-4" />
            Register Farmer
          </button>
        }
      />

      <div className="glass-card rounded-2xl p-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, mobile, or code..."
            className="w-full rounded-xl border border-white/10 bg-white/5 py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400/50 focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="glass-card rounded-2xl p-8 text-center text-xs text-slate-400">
          Loading farmers...
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No farmers found"
          description="Register your first farmer to start creating bookings and tracking fields."
        />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="p-4 font-medium">Code</th>
                <th className="p-4 font-medium">Name</th>
                <th className="p-4 font-medium">Mobile</th>
                <th className="p-4 font-medium">Village</th>
                <th className="p-4 font-medium">District</th>
                <th className="p-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.map((f) => (
                <tr key={f.id} className="hover:bg-white/5">
                  <td className="p-4 font-mono text-emerald-300">{f.farmer_code}</td>
                  <td className="p-4 font-medium text-white">{f.full_name}</td>
                  <td className="p-4 text-slate-300">
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="h-3 w-3 text-slate-400" />
                      {f.mobile}
                    </span>
                  </td>
                  <td className="p-4 text-slate-300">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3 w-3 text-slate-400" />
                      {f.village?.name || '—'}
                    </span>
                  </td>
                  <td className="p-4 text-slate-400">{f.district || f.village?.district || '—'}</td>
                  <td className="p-4 text-right space-x-2">
                    <button
                      onClick={() => openEdit(f)}
                      className="rounded-lg bg-white/5 p-1.5 text-slate-300 hover:bg-white/10"
                      aria-label="Edit farmer"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(f)}
                      className="rounded-lg bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20"
                      aria-label="Archive farmer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Farmer' : 'Register New Farmer'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Full Name *</label>
              <input
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Mobile Number *</label>
              <input
                required
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Village</label>
              <select
                value={form.village_id}
                onChange={(e) => setForm({ ...form, village_id: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
              >
                <option value="">Select Village</option>
                {villages.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.district})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">District</label>
              <input
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">ID Type</label>
              <input
                value={form.id_type}
                onChange={(e) => setForm({ ...form, id_type: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">ID Number</label>
              <input
                value={form.id_number}
                onChange={(e) => setForm({ ...form, id_number: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Address</label>
            <textarea
              rows={2}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-white/10 px-4 py-2 text-xs text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"
            >
              {saving ? 'Saving...' : 'Save Farmer'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleArchive}
        loading={saving}
        title="Archive Farmer"
        description={`Are you sure you want to archive ${deleteTarget?.full_name}? Historical bookings and payments will be preserved.`}
      />
    </div>
  )
}
