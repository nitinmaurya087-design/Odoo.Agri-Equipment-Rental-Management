'use client'

import { useEffect, useState } from 'react'
import { Plus, Tractor, Gauge, AlertTriangle } from 'lucide-react'
import { Equipment, EquipmentCategory } from '@/types/database'
import { formatINR } from '@/lib/utils'
import { PageHeader, StatusBadge, Modal, EmptyState } from '@/components/ui/DataUI'

const CATEGORIES: EquipmentCategory[] = ['tractor', 'rotavator', 'cultivator', 'seed_drill', 'harvester', 'thresher', 'sprayer', 'plough', 'other']

interface RuntimeAsset {
  id: string
  name: string
  serial_number?: string | null
  current_engine_hours?: number
  next_service_hours?: number
  remainingHours?: number
  alertLevel?: 'ok' | 'upcoming' | 'due' | 'overdue'
}

interface RuntimeLog {
  id: string
  equipment_name?: string | null
  previous_hours: number
  reading_hours: number
  hours_delta: number
  is_admin_correction: boolean
  recorded_at: string
}

export default function EquipmentPage() {
  const [items, setItems] = useState<Equipment[]>([])
  const [assets, setAssets] = useState<RuntimeAsset[]>([])
  const [logs, setLogs] = useState<RuntimeLog[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [meterTarget, setMeterTarget] = useState<Equipment | null>(null)
  const [readingHours, setReadingHours] = useState('')
  const [isCorrection, setIsCorrection] = useState(false)
  const [correctionReason, setCorrectionReason] = useState('')
  const [meterError, setMeterError] = useState<string | null>(null)
  const [savingMeter, setSavingMeter] = useState(false)
  const [form, setForm] = useState({ name: '', category: 'tractor' as EquipmentCategory, brand: '', hourly_rate: '1000', daily_rate: '3500', per_acre_rate: '900' })

  async function loadData() {
    const [eRes, rRes] = await Promise.all([
      fetch('/api/equipment', { credentials: 'same-origin', cache: 'no-store' }),
      fetch('/api/equipment/runtime', { credentials: 'same-origin', cache: 'no-store' }),
    ])
    if (eRes.ok) setItems((await eRes.json()).data || [])
    if (rRes.ok) {
      const rJson = await rRes.json()
      setAssets(rJson.assets || [])
      setLogs(rJson.data || [])
    }
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    const res = await fetch('/api/equipment', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        hourly_rate: Number(form.hourly_rate),
        daily_rate: Number(form.daily_rate),
        per_acre_rate: Number(form.per_acre_rate),
      }),
    })
    if (res.ok) {
      setModalOpen(false)
      setForm({ name: '', category: 'tractor', brand: '', hourly_rate: '1000', daily_rate: '3500', per_acre_rate: '900' })
      void loadData()
    }
  }

  async function handleLogMeter(e: React.FormEvent) {
    e.preventDefault()
    if (!meterTarget) return
    setMeterError(null)
    setSavingMeter(true)
    try {
      const res = await fetch('/api/equipment/runtime', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          equipment_id: meterTarget.id,
          reading_hours: Number(readingHours),
          is_admin_correction: isCorrection,
          correction_reason: correctionReason.trim() || null,
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        setMeterError(json.error || 'Could not record engine-hour reading.')
        return
      }
      setMeterTarget(null)
      setCorrectionReason('')
      setIsCorrection(false)
      void loadData()
    } finally {
      setSavingMeter(false)
    }
  }

  const getAssetMeta = (id: string) => assets.find((a) => a.id === id)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Equipment Fleet"
        description="Manage tractors, harvesters, rotavators, rental rates, and engine-hour runtime meters"
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
          >
            <Plus className="h-4 w-4" />
            Add Equipment
          </button>
        }
      />

      {items.length === 0 ? (
        <EmptyState title="No equipment added" description="Add agricultural machinery to start accepting bookings and tracking runtime." />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {items.map((eq) => {
            const meta = getAssetMeta(eq.id)
            const alert = meta?.alertLevel || 'ok'
            return (
              <div key={eq.id} className="glass-card rounded-2xl border border-white/10 p-5 space-y-3">
                <div className="flex justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Tractor className="h-5 w-5 text-emerald-400 shrink-0" />
                    <div>
                      <h3 className="text-sm font-semibold text-white">{eq.name}</h3>
                      <p className="text-[11px] text-slate-400 capitalize">{eq.category.replace(/_/g, ' ')}</p>
                    </div>
                  </div>
                  <StatusBadge status={eq.status} />
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs bg-white/5 rounded-xl p-2.5">
                  <div><p className="text-[10px] text-slate-400">Hourly</p><p className="text-white font-semibold">{formatINR(eq.hourly_rate)}</p></div>
                  <div><p className="text-[10px] text-slate-400">Daily</p><p className="text-white font-semibold">{formatINR(eq.daily_rate)}</p></div>
                  <div><p className="text-[10px] text-slate-400">Acre</p><p className="text-emerald-300 font-semibold">{formatINR(eq.per_acre_rate)}</p></div>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 text-slate-300">
                    <Gauge className="h-3.5 w-3.5 text-sky-400" />
                    {Number(meta?.current_engine_hours || 0)} hrs
                  </span>
                  {alert !== 'ok' ? (
                    <span className={`inline-flex items-center gap-1 font-semibold uppercase ${alert === 'overdue' || alert === 'due' ? 'text-rose-300' : 'text-amber-300'}`}>
                      <AlertTriangle className="h-3 w-3" /> Service {alert}
                    </span>
                  ) : (
                    <span className="text-slate-400">Next: {Number(meta?.next_service_hours || 250)} hrs</span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setMeterTarget(eq)
                    setReadingHours(String(Number(meta?.current_engine_hours || 0)))
                    setMeterError(null)
                    setIsCorrection(false)
                    setCorrectionReason('')
                  }}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 py-2 text-xs font-medium text-white hover:bg-white/10 transition"
                >
                  <Gauge className="h-3.5 w-3.5 text-emerald-400" />
                  Log Runtime Meter
                </button>
              </div>
            )
          })}
        </div>
      )}

      {logs.length > 0 && (
        <section className="glass-card rounded-2xl border border-white/10 overflow-x-auto">
          <div className="border-b border-white/10 px-4 py-3">
            <h2 className="text-sm font-semibold text-white">Runtime Meter History</h2>
          </div>
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="p-3">Equipment</th>
                <th className="p-3">Previous (hrs)</th>
                <th className="p-3">New Reading (hrs)</th>
                <th className="p-3">Delta</th>
                <th className="p-3">Recorded At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {logs.slice(0, 20).map((log) => (
                <tr key={log.id}>
                  <td className="p-3 text-white">{log.equipment_name || '—'}</td>
                  <td className="p-3 text-slate-400">{Number(log.previous_hours)}</td>
                  <td className="p-3 font-semibold text-emerald-300">{Number(log.reading_hours)}</td>
                  <td className={`p-3 font-medium ${Number(log.hours_delta) < 0 ? 'text-amber-300' : 'text-sky-300'}`}>
                    {Number(log.hours_delta) > 0 ? `+${Number(log.hours_delta)}` : Number(log.hours_delta)} hrs
                    {log.is_admin_correction ? ' (correction)' : ''}
                  </td>
                  <td className="p-3 text-slate-400">{new Date(log.recorded_at).toLocaleString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Equipment">
        <form onSubmit={handleCreate} className="space-y-3">
          <input required placeholder="Equipment Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as EquipmentCategory })} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white capitalize">
            {CATEGORIES.map((c) => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
          </select>
          <div className="grid grid-cols-3 gap-2">
            <div><label className="mb-1 block text-[10px] text-slate-400">₹/hr</label><input type="number" value={form.hourly_rate} onChange={(e) => setForm({ ...form, hourly_rate: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /></div>
            <div><label className="mb-1 block text-[10px] text-slate-400">₹/day</label><input type="number" value={form.daily_rate} onChange={(e) => setForm({ ...form, daily_rate: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /></div>
            <div><label className="mb-1 block text-[10px] text-slate-400">₹/acre</label><input type="number" value={form.per_acre_rate} onChange={(e) => setForm({ ...form, per_acre_rate: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /></div>
          </div>
          <button type="submit" className="w-full rounded-xl bg-emerald-500 py-2 text-xs font-semibold text-slate-950">Save</button>
        </form>
      </Modal>

      <Modal open={!!meterTarget} onClose={() => setMeterTarget(null)} title={`Log Runtime Meter — ${meterTarget?.name || ''}`}>
        <form onSubmit={handleLogMeter} className="space-y-3">
          {meterError && <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-300">{meterError}</div>}
          <p className="text-xs text-slate-400">
            Previous Reading: <strong className="text-white">{Number(meterTarget ? getAssetMeta(meterTarget.id)?.current_engine_hours || 0 : 0)} hrs</strong>
          </p>
          <div>
            <label htmlFor="rt-hours" className="mb-1 block text-[11px] text-slate-400">New Engine Hour Reading *</label>
            <input
              id="rt-hours"
              type="number"
              required
              min="0"
              step="0.1"
              value={readingHours}
              onChange={(e) => setReadingHours(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input type="checkbox" checked={isCorrection} onChange={(e) => setIsCorrection(e.target.checked)} />
            Admin meter correction (required for lower readings)
          </label>
          {isCorrection && (
            <input
              required
              placeholder="Documented correction reason (min 5 chars)"
              value={correctionReason}
              onChange={(e) => setCorrectionReason(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
          )}
          <button type="submit" disabled={savingMeter} className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950 disabled:opacity-60">
            {savingMeter ? 'Saving...' : 'Save Meter Reading'}
          </button>
        </form>
      </Modal>
    </div>
  )
}
