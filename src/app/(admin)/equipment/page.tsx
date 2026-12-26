'use client'

import { useEffect, useState } from 'react'
import { Plus, Tractor } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Equipment, EquipmentCategory } from '@/types/database'
import { formatINR, generateCode } from '@/lib/utils'
import { PageHeader, StatusBadge, Modal, EmptyState } from '@/components/ui/DataUI'

const CATEGORIES: EquipmentCategory[] = [
  'tractor',
  'rotavator',
  'cultivator',
  'seed_drill',
  'harvester',
  'thresher',
  'sprayer',
  'plough',
  'other',
]

export default function EquipmentPage() {
  const [items, setItems] = useState<Equipment[]>([])
  const [loading, setLoading] = useState(true)
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({
    name: '',
    category: 'tractor' as EquipmentCategory,
    brand: '',
    model: '',
    registration_number: '',
    hourly_rate: '500',
    daily_rate: '3500',
    per_acre_rate: '1200',
    location: '',
  })

  async function loadData() {
    setLoading(true)
    const supabase = createClient()
    const { data } = await supabase
      .from('equipment')
      .select('*')
      .eq('is_archived', false)
      .order('created_at', { ascending: false })
    setItems((data as Equipment[]) || [])
    setLoading(false)
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    const supabase = createClient()
    const { error } = await supabase.from('equipment').insert({
      equipment_code: generateCode('EQP'),
      name: form.name.trim(),
      category: form.category,
      brand: form.brand.trim() || null,
      model: form.model.trim() || null,
      registration_number: form.registration_number.trim() || null,
      hourly_rate: Number(form.hourly_rate),
      daily_rate: Number(form.daily_rate),
      per_acre_rate: Number(form.per_acre_rate),
      location: form.location.trim() || null,
      status: 'available',
    })
    if (!error) {
      setModalOpen(false)
      loadData()
    }
  }

  const filtered =
    categoryFilter === 'all' ? items : items.filter((i) => i.category === categoryFilter)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Equipment Fleet"
        description="Manage tractors, harvesters, rotavators, and rental rates"
        actions={
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950"
          >
            <Plus className="h-4 w-4" />
            Add Equipment
          </button>
        }
      />

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setCategoryFilter('all')}
          className={`rounded-xl px-3 py-1.5 text-xs font-medium ${
            categoryFilter === 'all' ? 'bg-emerald-500 text-slate-950' : 'bg-white/5 text-slate-300'
          }`}
        >
          All
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setCategoryFilter(c)}
            className={`rounded-xl px-3 py-1.5 text-xs font-medium capitalize ${
              categoryFilter === c ? 'bg-emerald-500 text-slate-950' : 'bg-white/5 text-slate-300'
            }`}
          >
            {c.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="glass-card rounded-2xl p-8 text-center text-xs text-slate-400">
          Loading equipment...
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No equipment found"
          description="Add agricultural machinery to your fleet to enable bookings."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((eq) => (
            <div key={eq.id} className="glass-card rounded-2xl p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                    <Tractor className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">{eq.name}</h3>
                    <p className="text-[11px] text-slate-400 capitalize">
                      {eq.category.replace(/_/g, ' ')} • {eq.equipment_code}
                    </p>
                  </div>
                </div>
                <StatusBadge status={eq.status} />
              </div>
              <div className="grid grid-cols-3 gap-2 rounded-xl bg-white/5 p-3 text-center text-xs">
                <div>
                  <p className="text-[10px] text-slate-400">Hourly</p>
                  <p className="font-semibold text-white">{formatINR(eq.hourly_rate)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400">Daily</p>
                  <p className="font-semibold text-white">{formatINR(eq.daily_rate)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400">Per Acre</p>
                  <p className="font-semibold text-emerald-300">{formatINR(eq.per_acre_rate)}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Agricultural Equipment">
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              placeholder="Equipment Name (e.g. John Deere 5310)"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as EquipmentCategory })}
              className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white capitalize"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
            <input
              placeholder="Brand"
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <input
              placeholder="Registration No."
              value={form.registration_number}
              onChange={(e) => setForm({ ...form, registration_number: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Hourly Rate (₹)</label>
              <input
                type="number"
                min="0"
                required
                value={form.hourly_rate}
                onChange={(e) => setForm({ ...form, hourly_rate: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Daily Rate (₹)</label>
              <input
                type="number"
                min="0"
                required
                value={form.daily_rate}
                onChange={(e) => setForm({ ...form, daily_rate: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950"
          >
            Save Equipment
          </button>
        </form>
      </Modal>
    </div>
  )
}
