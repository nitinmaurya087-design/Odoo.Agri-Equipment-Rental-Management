'use client'

import { useEffect, useMemo, useState } from 'react'
import { Plus, Fuel, IndianRupee, Gauge, Search, Trash2 } from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  AreaChart,
  Area,
} from 'recharts'
import { createClient } from '@/lib/supabase/client'
import { FuelEntry, Equipment, Job } from '@/types/database'
import { formatINR, formatIndianDate, generateCode } from '@/lib/utils'
import { PageHeader, StatCard, Modal, EmptyState, ConfirmDialog } from '@/components/ui/DataUI'

export default function FuelPage() {
  const [entries, setEntries] = useState<FuelEntry[]>([])
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<FuelEntry | null>(null)
  const [search, setSearch] = useState('')
  const [machineFilter, setMachineFilter] = useState('all')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    equipment_id: '',
    job_id: '',
    quantity_litres: '',
    total_cost: '',
    purchase_date: '',
    hour_meter_reading: '',
    supplier_name: '',
    payment_method: 'cash' as 'cash' | 'upi' | 'bank_transfer' | 'credit',
    notes: '',
  })

  async function loadData() {
    setLoading(true)
    const supabase = createClient()
    const [fRes, eRes, jRes] = await Promise.all([
      supabase
        .from('fuel_entries')
        .select('*, equipment:equipment(id, name, equipment_code), job:jobs(id, job_code, work_type, operating_hours)')
        .eq('is_archived', false)
        .order('purchase_date', { ascending: false }),
      supabase.from('equipment').select('id, name, equipment_code').eq('is_archived', false).order('name'),
      supabase.from('jobs').select('id, job_code, work_type, operating_hours, equipment_id').order('job_date', { ascending: false }),
    ])
    setEntries((fRes.data as FuelEntry[]) || [])
    setEquipment((eRes.data as Equipment[]) || [])
    setJobs((jRes.data as Job[]) || [])
    setLoading(false)
  }

  useEffect(() => {
    const t = setTimeout(() => {
      setForm((prev) => ({
        ...prev,
        purchase_date: prev.purchase_date || new Date().toISOString().slice(0, 10),
      }))
      void loadData()
    }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const qty = Number(form.quantity_litres)
    const cost = Number(form.total_cost)
    if (Number.isNaN(qty) || qty <= 0 || Number.isNaN(cost) || cost <= 0) {
      setError('Diesel quantity and total cost must be positive numbers.')
      return
    }
    const meter = form.hour_meter_reading ? Number(form.hour_meter_reading) : null
    if (meter !== null && meter < 0) {
      setError('Hour meter reading cannot be negative.')
      return
    }

    setSaving(true)
    const supabase = createClient()
    const { error: insErr } = await supabase.from('fuel_entries').insert({
      entry_code: generateCode('FUL'),
      equipment_id: form.equipment_id,
      job_id: form.job_id || null,
      quantity_litres: qty,
      total_cost: cost,
      purchase_date: form.purchase_date || new Date().toISOString().slice(0, 10),
      hour_meter_reading: meter,
      supplier_name: form.supplier_name.trim() || null,
      payment_method: form.payment_method,
      notes: form.notes.trim() || null,
    })
    setSaving(false)
    if (insErr) {
      setError(insErr.message)
      return
    }
    setModalOpen(false)
    setForm({
      equipment_id: '',
      job_id: '',
      quantity_litres: '',
      total_cost: '',
      purchase_date: new Date().toISOString().slice(0, 10),
      hour_meter_reading: '',
      supplier_name: '',
      payment_method: 'cash',
      notes: '',
    })
    loadData()
  }

  async function handleArchive() {
    if (!deleteTarget) return
    setSaving(true)
    const supabase = createClient()
    await supabase.from('fuel_entries').update({ is_archived: true }).eq('id', deleteTarget.id)
    setSaving(false)
    setDeleteTarget(null)
    loadData()
  }

  const filtered = useMemo(() => {
    return entries.filter((entry) => {
      const matchesMachine = machineFilter === 'all' || entry.equipment_id === machineFilter
      const q = search.toLowerCase()
      const matchesSearch =
        !q ||
        entry.entry_code.toLowerCase().includes(q) ||
        (entry.equipment?.name || '').toLowerCase().includes(q) ||
        (entry.job?.job_code || '').toLowerCase().includes(q) ||
        (entry.supplier_name || '').toLowerCase().includes(q)
      return matchesMachine && matchesSearch
    })
  }, [entries, machineFilter, search])

  const totalLitres = filtered.reduce((s, x) => s + Number(x.quantity_litres || 0), 0)
  const totalExpense = filtered.reduce((s, x) => s + Number(x.total_cost || 0), 0)
  const avgCostPerLitre = totalLitres > 0 ? totalExpense / totalLitres : 0
  const totalHoursFromLinkedJobs = filtered.reduce(
    (s, x) => s + Number(x.job?.operating_hours || 0),
    0
  )
  const avgLitresPerHour =
    totalHoursFromLinkedJobs > 0 ? totalLitres / totalHoursFromLinkedJobs : 0

  const machineChart = useMemo(() => {
    const map: Record<string, number> = {}
    filtered.forEach((e) => {
      const name = e.equipment?.name || 'Unknown'
      map[name] = (map[name] || 0) + Number(e.total_cost || 0)
    })
    return Object.entries(map).map(([machine, cost]) => ({ machine, cost }))
  }, [filtered])

  const monthlyChart = useMemo(() => {
    const map: Record<string, number> = {}
    filtered.forEach((e) => {
      const d = new Date(e.purchase_date)
      if (!Number.isNaN(d.getTime())) {
        const key = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' })
        map[key] = (map[key] || 0) + Number(e.total_cost || 0)
      }
    })
    return Object.entries(map).map(([month, expense]) => ({ month, expense }))
  }, [filtered])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fuel / Diesel Management"
        description="Track diesel consumption, cost per litre, machine running costs, and fuel per job"
        actions={
          <button
            onClick={() => {
              setError(null)
              setModalOpen(true)
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 shadow-lg shadow-emerald-500/20"
          >
            <Plus className="h-4 w-4" />
            Add Fuel Entry
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Diesel Expense"
          value={formatINR(totalExpense)}
          icon={<IndianRupee className="h-5 w-5" />}
          accent="emerald"
        />
        <StatCard
          label="Total Diesel Purchased"
          value={`${totalLitres.toFixed(1)} L`}
          icon={<Fuel className="h-5 w-5" />}
          accent="cyan"
        />
        <StatCard
          label="Avg. Cost / Litre"
          value={formatINR(avgCostPerLitre)}
          icon={<Gauge className="h-5 w-5" />}
          accent="amber"
        />
        <StatCard
          label="Avg. L / Operating Hr"
          value={totalHoursFromLinkedJobs > 0 ? `${avgLitresPerHour.toFixed(2)} L/hr` : '—'}
          subtext={totalHoursFromLinkedJobs > 0 ? `${totalHoursFromLinkedJobs.toFixed(1)} linked hrs` : 'Link jobs for L/hr'}
          icon={<Gauge className="h-5 w-5" />}
          accent="rose"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="glass-card rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-white mb-4">Monthly Diesel Expense (₹)</h2>
          <div className="h-56 w-full">
            {monthlyChart.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyChart}>
                  <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '12px',
                    }}
                  />
                  <Area type="monotone" dataKey="expense" stroke="#06b6d4" fill="#06b6d4" fillOpacity={0.2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                No fuel expense data yet.
              </div>
            )}
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-white mb-4">Machine-wise Fuel Cost (₹)</h2>
          <div className="h-56 w-full">
            {machineChart.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={machineChart}>
                  <XAxis dataKey="machine" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '12px',
                    }}
                  />
                  <Bar dataKey="cost" fill="#10b981" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                Log fuel entries to see machine costs.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search entry code, machine, job, supplier..."
            className="w-full rounded-xl border border-white/10 bg-white/5 py-2 pl-9 pr-3 text-xs text-white"
          />
        </div>
        <select
          value={machineFilter}
          onChange={(e) => setMachineFilter(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
        >
          <option value="all">All Machines</option>
          {equipment.map((eq) => (
            <option key={eq.id} value={eq.id}>
              {eq.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="glass-card rounded-2xl p-8 text-center text-xs text-slate-400">
          Loading fuel history...
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No fuel entries recorded"
          description="Add your first diesel purchase to track running costs and consumption."
        />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="p-4 font-medium">Code</th>
                <th className="p-4 font-medium">Machine</th>
                <th className="p-4 font-medium">Job Ref</th>
                <th className="p-4 font-medium">Date</th>
                <th className="p-4 font-medium">Litres</th>
                <th className="p-4 font-medium">Cost</th>
                <th className="p-4 font-medium">₹ / L</th>
                <th className="p-4 font-medium">Hour Meter</th>
                <th className="p-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.map((entry) => {
                const cpl =
                  entry.cost_per_litre ??
                  (entry.quantity_litres > 0 ? entry.total_cost / entry.quantity_litres : 0)
                return (
                  <tr key={entry.id} className="hover:bg-white/5">
                    <td className="p-4 font-mono text-emerald-300">{entry.entry_code}</td>
                    <td className="p-4 font-medium text-white">{entry.equipment?.name || '—'}</td>
                    <td className="p-4 text-slate-400">{entry.job?.job_code || '—'}</td>
                    <td className="p-4 text-slate-400">{formatIndianDate(entry.purchase_date)}</td>
                    <td className="p-4 text-cyan-300">{Number(entry.quantity_litres).toFixed(2)} L</td>
                    <td className="p-4 font-semibold text-white">{formatINR(entry.total_cost)}</td>
                    <td className="p-4 text-slate-300">{formatINR(cpl)}</td>
                    <td className="p-4 text-slate-400">{entry.hour_meter_reading ?? '—'}</td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => setDeleteTarget(entry)}
                        className="rounded-lg bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20"
                        aria-label="Archive fuel entry"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Fuel / Diesel Entry">
        <form onSubmit={handleSave} className="space-y-3">
          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              required
              value={form.equipment_id}
              onChange={(e) => setForm({ ...form, equipment_id: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
            >
              <option value="">Select Machine *</option>
              {equipment.map((eq) => (
                <option key={eq.id} value={eq.id}>
                  {eq.name}
                </option>
              ))}
            </select>
            <select
              value={form.job_id}
              onChange={(e) => setForm({ ...form, job_id: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
            >
              <option value="">Link Job (Optional)</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.job_code} — {j.work_type}
                </option>
              ))}
            </select>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              placeholder="Diesel Quantity (Litres) *"
              value={form.quantity_litres}
              onChange={(e) => setForm({ ...form, quantity_litres: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              placeholder="Total Cost (₹) *"
              value={form.total_cost}
              onChange={(e) => setForm({ ...form, total_cost: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <input
              type="date"
              required
              value={form.purchase_date}
              onChange={(e) => setForm({ ...form, purchase_date: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <input
              type="number"
              step="0.1"
              min="0"
              placeholder="Hour Meter Reading"
              value={form.hour_meter_reading}
              onChange={(e) => setForm({ ...form, hour_meter_reading: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <input
              placeholder="Fuel Station / Supplier"
              value={form.supplier_name}
              onChange={(e) => setForm({ ...form, supplier_name: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <select
              value={form.payment_method}
              onChange={(e) =>
                setForm({
                  ...form,
                  payment_method: e.target.value as 'cash' | 'upi' | 'bank_transfer' | 'credit',
                })
              }
              className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
            >
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="credit">Credit</option>
            </select>
          </div>
          <textarea
            rows={2}
            placeholder="Notes (optional)"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
          />
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950"
          >
            {saving ? 'Saving...' : 'Save Fuel Entry'}
          </button>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleArchive}
        loading={saving}
        title="Archive Fuel Entry"
        description={`Archive fuel entry ${deleteTarget?.entry_code}? It will be excluded from active cost reports.`}
      />
    </div>
  )
}
