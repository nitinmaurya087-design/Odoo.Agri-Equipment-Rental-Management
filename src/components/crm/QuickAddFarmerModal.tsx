'use client'

import { useState } from 'react'
import { UserPlus } from 'lucide-react'
import type { Farmer, Village } from '@/types/database'
import { FARMER_CATEGORIES, applyFarmerCategoryToNotes } from '@/lib/farmer-categories'
import { Modal } from '@/components/ui/DataUI'

interface QuickAddFarmerModalProps {
  open: boolean
  onClose: () => void
  onCreated: (farmer: Farmer) => void
  villages?: Village[]
}

export function QuickAddFarmerModal({
  open,
  onClose,
  onCreated,
  villages = [],
}: QuickAddFarmerModalProps) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    full_name: '',
    mobile: '',
    category: 'Small / Marginal',
    district: '',
    village_id: '',
    address: '',
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const res = await fetch('/api/farmers', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: form.full_name.trim(),
          mobile: form.mobile.trim(),
          district: form.district.trim() || null,
          village_id: form.village_id || null,
          address: form.address.trim() || null,
          notes: applyFarmerCategoryToNotes(form.category, null),
        }),
      })
      const body = (await res.json().catch(() => null)) as { data?: Farmer; error?: string } | null
      if (!res.ok || !body?.data) {
        setError(body?.error || 'Could not register farmer. Check name (2+ chars) and mobile (8+ digits).')
        return
      }
      setForm({
        full_name: '',
        mobile: '',
        category: 'Small / Marginal',
        district: '',
        village_id: '',
        address: '',
      })
      onCreated(body.data)
      onClose()
    } catch {
      setError('Network error while registering farmer.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Quick Add Farmer / नया किसान जोड़ें">
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-300">
            {error}
          </div>
        )}
        <div>
          <label className="mb-1 block text-[11px] text-slate-400">Full Name / पूरा नाम *</label>
          <input
            required
            minLength={2}
            placeholder="e.g. Ramesh Kumar Verma"
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-slate-500"
          />
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">Mobile / मोबाइल *</label>
            <input
              required
              minLength={8}
              placeholder="9876543210"
              value={form.mobile}
              onChange={(e) => setForm({ ...form, mobile: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-slate-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">Farmer Category / श्रेणी *</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
            >
              {FARMER_CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.labelEn} ({cat.labelHi})
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">District / जिला</label>
            <input
              placeholder="e.g. Barabanki"
              value={form.district}
              onChange={(e) => setForm({ ...form, district: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-slate-500"
            />
          </div>
          {villages.length > 0 ? (
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Village / गांव</label>
              <select
                value={form.village_id}
                onChange={(e) => setForm({ ...form, village_id: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
              >
                <option value="">Select Village</option>
                {villages.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Village / Address</label>
              <input
                placeholder="e.g. Rampur Kalan"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-slate-500"
              />
            </div>
          )}
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60 transition"
        >
          <UserPlus className="h-4 w-4" />
          {saving ? 'Saving Farmer...' : 'Save & Select Farmer'}
        </button>
      </form>
    </Modal>
  )
}
