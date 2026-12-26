'use client'

import { useState, useMemo } from 'react'
import { Plus, Search, Eye, Pencil, Trash2, MapPin, Phone, Sprout } from 'lucide-react'
import { useDemo } from '@/components/demo/DemoContext'
import type { DemoFarmer } from '@/lib/demo-data'
import { formatINR } from '@/lib/utils'
import { PageHeader, StatusBadge, DemoModal, SampleNotice, EmptyState } from '@/components/demo/DemoUI'

export default function DemoFarmersPage() {
  const { farmers, bookings, addFarmer, updateFarmer, deleteFarmer } = useDemo()
  const [search, setSearch] = useState('')
  const [villageFilter, setVillageFilter] = useState('All')
  const [selectedFarmer, setSelectedFarmer] = useState<DemoFarmer | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<DemoFarmer | null>(null)

  const [form, setForm] = useState({
    name: '',
    phone: '',
    village: '',
    district: 'Barabanki',
    landAreaAcres: '5',
    primaryCrop: 'Wheat',
    groupName: '',
    status: 'Active' as DemoFarmer['status'],
  })

  const villages = useMemo(
    () => ['All', ...Array.from(new Set(farmers.map((f) => f.village)))],
    [farmers]
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return farmers.filter((f) => {
      const matchesVillage = villageFilter === 'All' || f.village === villageFilter
      const matchesQuery =
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.code.toLowerCase().includes(q) ||
        f.village.toLowerCase().includes(q) ||
        f.primaryCrop.toLowerCase().includes(q)
      return matchesVillage && matchesQuery
    })
  }, [farmers, search, villageFilter])

  function openCreate() {
    setEditing(null)
    setForm({
      name: '',
      phone: '',
      village: '',
      district: 'Barabanki',
      landAreaAcres: '5',
      primaryCrop: 'Wheat',
      groupName: '',
      status: 'Active',
    })
    setFormOpen(true)
  }

  function openEdit(farmer: DemoFarmer) {
    setEditing(farmer)
    setForm({
      name: farmer.name,
      phone: farmer.phone,
      village: farmer.village,
      district: farmer.district,
      landAreaAcres: String(farmer.landAreaAcres),
      primaryCrop: farmer.primaryCrop,
      groupName: farmer.groupName || '',
      status: farmer.status,
    })
    setFormOpen(true)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const payload = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      village: form.village.trim(),
      district: form.district.trim(),
      landAreaAcres: Number(form.landAreaAcres) || 0,
      primaryCrop: form.primaryCrop.trim(),
      groupName: form.groupName.trim() || undefined,
      status: form.status,
    }
    if (editing) {
      updateFarmer(editing.id, payload)
    } else {
      addFarmer(payload)
    }
    setFormOpen(false)
  }

  const farmerBookings = selectedFarmer
    ? bookings.filter((b) => b.farmerId === selectedFarmer.id)
    : []

  return (
    <div className="space-y-6">
      <PageHeader
        title="Farmers"
        subtitle="Manage registered farmers, village details, land holdings, and rental booking history."
        action={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 transition"
          >
            <Plus className="h-4 w-4" />
            Add Farmer
          </button>
        }
      />

      <SampleNotice />

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, code, village, or crop..."
            className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
          />
        </div>
        <select
          value={villageFilter}
          onChange={(e) => setVillageFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:outline-none"
        >
          {villages.map((v) => (
            <option key={v} value={v}>
              {v === 'All' ? 'All Villages' : v}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState title="No farmers matched" description="Try adjusting your search or village filter." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Farmer</th>
                  <th className="px-4 py-3">Village</th>
                  <th className="px-4 py-3">Land / Crop</th>
                  <th className="px-4 py-3">Total Spent</th>
                  <th className="px-4 py-3">Pending Dues</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{f.name}</p>
                      <p className="text-[11px] text-slate-500">{f.code} · {f.phone}</p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      <p>{f.village}</p>
                      <p className="text-[11px] text-slate-400">{f.district}</p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      <p className="font-medium">{f.landAreaAcres} acres</p>
                      <p className="text-[11px] text-slate-400">{f.primaryCrop}</p>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-900">{formatINR(f.totalSpent)}</td>
                    <td className={`px-4 py-3.5 font-semibold ${f.pendingDues > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {formatINR(f.pendingDues)}
                    </td>
                    <td className="px-4 py-3.5"><StatusBadge status={f.status} /></td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedFarmer(f)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200"
                          title="View profile"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(f)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-200"
                          title="Edit farmer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteFarmer(f.id)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
                          title="Remove from demo preview"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      <DemoModal
        open={formOpen}
        title={editing ? 'Edit Farmer (Demo)' : 'Add New Farmer (Demo)'}
        subtitle="Preview form — updates local sample data only"
        onClose={() => setFormOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              placeholder="e.g. Mohan Lal Verma (Sample)"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Mobile *</label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
                placeholder="98XXX-00000"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Village *</label>
              <input
                required
                value={form.village}
                onChange={(e) => setForm({ ...form, village: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
                placeholder="Rampur Kalan"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">District</label>
              <input
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Land Area (Acres)</label>
              <input
                type="number"
                min="0.5"
                step="0.5"
                value={form.landAreaAcres}
                onChange={(e) => setForm({ ...form, landAreaAcres: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Primary Crop</label>
              <input
                value={form.primaryCrop}
                onChange={(e) => setForm({ ...form, primaryCrop: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Farmer Group (Optional)</label>
              <input
                value={form.groupName}
                onChange={(e) => setForm({ ...form, groupName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
                placeholder="e.g. Kisan Samuh"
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
              {editing ? 'Save Changes' : 'Add Farmer'}
            </button>
          </div>
        </form>
      </DemoModal>

      {/* Profile Modal */}
      <DemoModal
        open={Boolean(selectedFarmer)}
        title={selectedFarmer?.name || 'Farmer Profile'}
        subtitle={`${selectedFarmer?.code || ''} · Sample Farmer Record`}
        onClose={() => setSelectedFarmer(null)}
      >
        {selectedFarmer && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-xs">
              <div className="flex items-center gap-2 text-slate-700">
                <Phone className="h-3.5 w-3.5 text-emerald-600" />
                {selectedFarmer.phone}
              </div>
              <div className="flex items-center gap-2 text-slate-700">
                <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                {selectedFarmer.village}, {selectedFarmer.district}
              </div>
              <div className="flex items-center gap-2 text-slate-700">
                <Sprout className="h-3.5 w-3.5 text-emerald-600" />
                {selectedFarmer.primaryCrop}
              </div>
              <div className="text-slate-700 font-medium">
                {selectedFarmer.landAreaAcres} acres (~{(selectedFarmer.landAreaAcres * 1.6).toFixed(1)} bigha)
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 p-3">
                <p className="text-[11px] text-slate-500">Total Rental Spend</p>
                <p className="mt-1 text-base font-bold text-slate-900">{formatINR(selectedFarmer.totalSpent)}</p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <p className="text-[11px] text-slate-500">Pending Dues</p>
                <p className={`mt-1 text-base font-bold ${selectedFarmer.pendingDues > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {formatINR(selectedFarmer.pendingDues)}
                </p>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-900 mb-2">Booking History</h3>
              {farmerBookings.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                  No bookings recorded for this sample farmer yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {farmerBookings.map((b) => (
                    <div key={b.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs">
                      <div>
                        <p className="font-semibold text-slate-900">{b.bookingNo} · {b.equipmentName}</p>
                        <p className="text-[11px] text-slate-500">{b.startDate} · {b.duration} {b.unit}(s)</p>
                      </div>
                      <div className="text-right space-y-1">
                        <p className="font-semibold text-slate-900">{formatINR(b.amount)}</p>
                        <StatusBadge status={b.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </DemoModal>
    </div>
  )
}
