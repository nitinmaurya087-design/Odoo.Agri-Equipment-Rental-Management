'use client'

import { useState, useMemo } from 'react'
import { Plus, Search, Pencil, Tractor, Wrench } from 'lucide-react'
import { useDemo } from '@/components/demo/DemoContext'
import type { DemoEquipment } from '@/lib/demo-data'
import { formatINR } from '@/lib/utils'
import { PageHeader, StatusBadge, DemoModal, SampleNotice, EmptyState } from '@/components/demo/DemoUI'

const CATEGORIES: Array<DemoEquipment['category']> = [
  'Tractor',
  'Harvester',
  'Rotavator',
  'Seed Drill',
  'Small Tools',
]

export default function DemoEquipmentPage() {
  const { equipment, addEquipment, updateEquipment } = useDemo()
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<DemoEquipment | null>(null)

  const [form, setForm] = useState({
    name: '',
    category: 'Tractor' as DemoEquipment['category'],
    brand: '',
    registrationNo: '',
    rateAmount: '1000',
    rateUnit: 'hour' as DemoEquipment['rateUnit'],
    status: 'Available' as DemoEquipment['status'],
    lastServiceDate: '2026-12-01',
    nextServiceDate: '2027-02-01',
  })

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return equipment.filter((e) => {
      const okCat = categoryFilter === 'All' || e.category === categoryFilter
      const okStatus = statusFilter === 'All' || e.status === statusFilter
      const okQ =
        !q ||
        e.name.toLowerCase().includes(q) ||
        e.brand.toLowerCase().includes(q) ||
        e.registrationNo.toLowerCase().includes(q) ||
        e.code.toLowerCase().includes(q)
      return okCat && okStatus && okQ
    })
  }, [equipment, search, categoryFilter, statusFilter])

  function openCreate() {
    setEditing(null)
    setForm({
      name: '',
      category: 'Tractor',
      brand: '',
      registrationNo: '',
      rateAmount: '1000',
      rateUnit: 'hour',
      status: 'Available',
      lastServiceDate: '2026-12-01',
      nextServiceDate: '2027-02-01',
    })
    setFormOpen(true)
  }

  function openEdit(item: DemoEquipment) {
    setEditing(item)
    setForm({
      name: item.name,
      category: item.category,
      brand: item.brand,
      registrationNo: item.registrationNo,
      rateAmount: String(item.rateAmount),
      rateUnit: item.rateUnit,
      status: item.status,
      lastServiceDate: item.lastServiceDate,
      nextServiceDate: item.nextServiceDate,
    })
    setFormOpen(true)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const payload = {
      name: form.name.trim(),
      category: form.category,
      brand: form.brand.trim(),
      registrationNo: form.registrationNo.trim(),
      rateAmount: Number(form.rateAmount) || 0,
      rateUnit: form.rateUnit,
      status: form.status,
      lastServiceDate: form.lastServiceDate,
      nextServiceDate: form.nextServiceDate,
    }
    if (editing) {
      updateEquipment(editing.id, payload)
    } else {
      addEquipment(payload)
    }
    setFormOpen(false)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Equipment Fleet"
        subtitle="Track tractors, harvesters, rotavators, small tools, rental pricing, and service status."
        action={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 transition"
          >
            <Plus className="h-4 w-4" />
            Add Equipment
          </button>
        }
      />

      <SampleNotice />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search machine name, brand, or reg. no..."
            className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:outline-none"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:outline-none"
        >
          <option value="All">All Statuses</option>
          <option value="Available">Available</option>
          <option value="Booked">Booked</option>
          <option value="In Maintenance">In Maintenance</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No equipment found" description="Adjust filters or add a new sample machine." />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-emerald-200 transition"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100">
                    <Tractor className="h-5 w-5" />
                  </div>
                  <StatusBadge status={item.status} />
                </div>
                <h3 className="mt-3 text-sm font-semibold text-slate-900">{item.name}</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {item.category} · {item.brand} · <span className="font-mono">{item.registrationNo}</span>
                </p>

                <div className="mt-4 flex items-baseline justify-between border-y border-slate-100 py-3">
                  <div>
                    <p className="text-[11px] text-slate-500">Rental Rate</p>
                    <p className="text-base font-bold text-emerald-700">
                      {formatINR(item.rateAmount)}
                      <span className="text-xs font-medium text-slate-500"> / {item.rateUnit}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-slate-500">Meter Hours</p>
                    <p className="text-sm font-semibold text-slate-800">{item.hoursRun} hrs</p>
                  </div>
                </div>

                <div className="mt-3">
                  <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                    <span>Utilization</span>
                    <span className="font-semibold text-slate-700">{item.utilizationPct}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-600"
                      style={{ width: `${item.utilizationPct}%` }}
                    />
                  </div>
                </div>

                <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500">
                  <Wrench className="h-3.5 w-3.5 text-slate-400" />
                  Next service due: <span className="font-medium text-slate-700">{item.nextServiceDate}</span>
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <span className="text-[11px] font-mono text-slate-400">{item.code}</span>
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 transition"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <DemoModal
        open={formOpen}
        title={editing ? 'Edit Equipment (Demo)' : 'Add Equipment (Demo)'}
        subtitle="Local preview state only — does not alter production fleet"
        onClose={() => setFormOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Equipment Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              placeholder="e.g. Kubota MU4501 Tractor"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as DemoEquipment['category'] })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              >
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Brand *</label>
              <input
                required
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Registration / Ref No. *</label>
              <input
                required
                value={form.registrationNo}
                onChange={(e) => setForm({ ...form, registrationNo: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
                placeholder="UP-41-XX-0001"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as DemoEquipment['status'] })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              >
                <option value="Available">Available</option>
                <option value="Booked">Booked</option>
                <option value="In Maintenance">In Maintenance</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Rental Rate (₹) *</label>
              <input
                type="number"
                required
                min="1"
                value={form.rateAmount}
                onChange={(e) => setForm({ ...form, rateAmount: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Rate Unit</label>
              <select
                value={form.rateUnit}
                onChange={(e) => setForm({ ...form, rateUnit: e.target.value as DemoEquipment['rateUnit'] })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              >
                <option value="hour">per hour</option>
                <option value="acre">per acre</option>
                <option value="day">per day</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Last Service</label>
              <input
                type="date"
                value={form.lastServiceDate}
                onChange={(e) => setForm({ ...form, lastServiceDate: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Next Service Due</label>
              <input
                type="date"
                value={form.nextServiceDate}
                onChange={(e) => setForm({ ...form, nextServiceDate: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              {editing ? 'Save Equipment' : 'Add Equipment'}
            </button>
          </div>
        </form>
      </DemoModal>
    </div>
  )
}
