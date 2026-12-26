'use client'

import { useEffect, useState } from 'react'
import { Save } from 'lucide-react'
import { PageHeader } from '@/components/ui/DataUI'

export default function SettingsPage() {
  const [form, setForm] = useState({ business_name: 'KrishiFleet OS', contact_phone: '', contact_email: '', address: '', tax_enabled: false, tax_rate: '0', default_hourly_rate: '1000', default_daily_rate: '300' })
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => {
      fetch('/api/settings').then((r) => (r.ok ? r.json() : null)).then((j) => {
        if (j?.data) setForm({ ...j.data, tax_rate: String(j.data.tax_rate ?? 0), default_hourly_rate: String(j.data.default_hourly_rate ?? 1000), default_daily_rate: String(j.data.default_daily_rate ?? 300) })
      }).catch(() => {})
    }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    const res = await fetch('/api/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, tax_rate: Number(form.tax_rate), default_hourly_rate: Number(form.default_hourly_rate), default_daily_rate: Number(form.default_daily_rate) }) })
    if (res.ok) { setSaved(true); setTimeout(() => setSaved(false), 2500) }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Business profile, tax configuration, and default rental rates" />
      <form onSubmit={handleSave} className="glass-card rounded-2xl p-6 space-y-4">
        {saved && <div className="rounded-xl bg-emerald-500/15 p-3 text-xs text-emerald-300">Settings saved.</div>}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <input value={form.business_name} onChange={(e) => setForm({ ...form, business_name: e.target.value })} placeholder="Business Name" className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
          <input value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} placeholder="Phone" className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
          <input type="number" value={form.default_hourly_rate} onChange={(e) => setForm({ ...form, default_hourly_rate: e.target.value })} placeholder="Default Hourly Rate (₹)" className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
          <input type="number" value={form.default_daily_rate} onChange={(e) => setForm({ ...form, default_daily_rate: e.target.value })} placeholder="Default Daily Rate (₹)" className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" />
        </div>
        <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2 text-xs font-semibold text-slate-950"><Save className="h-4 w-4" />Save Settings</button>
      </form>
    </div>
  )
}
