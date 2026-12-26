'use client'

import { useEffect, useState } from 'react'
import { Save, Shield, CheckCircle2, AlertCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { formatIndianDateTime } from '@/lib/utils'
import { PageHeader, StatusBadge } from '@/components/ui/DataUI'

interface AuditLogRow {
  id: string
  entity_type: string
  action: string
  created_at: string
}

interface ProfileRow {
  id: string
  full_name: string
  email: string
  role: string
}

export default function SettingsPage() {
  const [form, setForm] = useState({
    business_name: 'KrishiFleet OS',
    contact_phone: '',
    contact_email: '',
    address: '',
    currency_code: 'INR',
    currency_symbol: '₹',
    tax_enabled: false,
    tax_label: 'GST',
    tax_rate: '0',
    default_hourly_rate: '650',
    default_daily_rate: '3500',
    notify_booking_events: true,
    notify_payment_events: true,
    notify_maintenance_alerts: true,
  })
  const [profiles, setProfiles] = useState<ProfileRow[]>([])
  const [logs, setLogs] = useState<AuditLogRow[]>([])
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function loadAll() {
    const [settingsRes] = await Promise.all([fetch('/api/settings').catch(() => null)])
    if (settingsRes?.ok) {
      const json = await settingsRes.json()
      if (json.data) {
        setForm({
          business_name: json.data.business_name || 'KrishiFleet OS',
          contact_phone: json.data.contact_phone || '',
          contact_email: json.data.contact_email || '',
          address: json.data.address || '',
          currency_code: json.data.currency_code || 'INR',
          currency_symbol: json.data.currency_symbol || '₹',
          tax_enabled: Boolean(json.data.tax_enabled),
          tax_label: json.data.tax_label || 'GST',
          tax_rate: String(json.data.tax_rate ?? 0),
          default_hourly_rate: String(json.data.default_hourly_rate ?? 650),
          default_daily_rate: String(json.data.default_daily_rate ?? 3500),
          notify_booking_events: Boolean(json.data.notify_booking_events),
          notify_payment_events: Boolean(json.data.notify_payment_events),
          notify_maintenance_alerts: Boolean(json.data.notify_maintenance_alerts),
        })
      }
    }

    const supabase = createClient()
    const [pRes, aRes] = await Promise.all([
      supabase.from('profiles').select('id, full_name, email, role').order('created_at', { ascending: false }),
      supabase.from('audit_logs').select('id, entity_type, action, created_at').order('created_at', { ascending: false }).limit(20),
    ])
    setProfiles((pRes.data as ProfileRow[]) || [])
    setLogs((aRes.data as AuditLogRow[]) || [])
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadAll() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setSaved(false)
    setError(null)
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        tax_rate: Number(form.tax_rate),
        default_hourly_rate: Number(form.default_hourly_rate),
        default_daily_rate: Number(form.default_daily_rate),
      }),
    })
    setSaving(false)
    if (!res.ok) {
      const json = await res.json().catch(() => ({}))
      setError(json.error || 'Failed to save settings')
      return
    }
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
    void loadAll()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & System Management"
        description="Configure business profile, explicit tax settings, default pricing, roles, and audit logs"
      />

      <form onSubmit={handleSave} className="glass-card rounded-2xl p-6 space-y-5">
        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {saved && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Settings saved and recorded in audit logs.</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-300">Business Name</label>
            <input
              required
              value={form.business_name}
              onChange={(e) => setForm({ ...form, business_name: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Contact Phone</label>
            <input
              value={form.contact_phone}
              onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
              placeholder="+91 ..."
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Contact Email</label>
            <input
              type="email"
              value={form.contact_email}
              onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
              placeholder="contact@yourdomain.com"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Business Address</label>
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Default Hourly Rate (₹)</label>
            <input
              type="number"
              min="0"
              value={form.default_hourly_rate}
              onChange={(e) => setForm({ ...form, default_hourly_rate: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Default Daily Rate (₹)</label>
            <input
              type="number"
              min="0"
              value={form.default_daily_rate}
              onChange={(e) => setForm({ ...form, default_daily_rate: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
          </div>
        </div>

        <div className="border-t border-white/10 pt-4 space-y-3">
          <h3 className="text-sm font-semibold text-white">Explicit Tax Configuration</h3>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-2 text-slate-300">
              <input
                type="checkbox"
                checked={form.tax_enabled}
                onChange={(e) => setForm({ ...form, tax_enabled: e.target.checked })}
                className="rounded border-white/20"
              />
              Enable Tax on Invoices (Default: Off / GST-Free)
            </label>
            {form.tax_enabled && (
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={form.tax_rate}
                onChange={(e) => setForm({ ...form, tax_rate: e.target.value })}
                placeholder="Rate %"
                className="w-28 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white"
              />
            )}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-5 py-2.5 text-xs font-semibold text-slate-950"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Configuration'}
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="glass-card rounded-2xl p-5 overflow-x-auto">
          <h2 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
            <Shield className="h-4 w-4 text-emerald-400" />
            Team Users & Roles
          </h2>
          {profiles.length === 0 ? (
            <p className="text-xs text-slate-400">No profiles found.</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="pb-2 font-medium">Name</th>
                  <th className="pb-2 font-medium">Email</th>
                  <th className="pb-2 font-medium">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {profiles.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 text-white">{p.full_name}</td>
                    <td className="py-2.5 text-slate-400">{p.email}</td>
                    <td className="py-2.5"><StatusBadge status={p.role} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="glass-card rounded-2xl p-5 overflow-x-auto">
          <h2 className="text-sm font-semibold text-white mb-4">Recent Audit Logs</h2>
          {logs.length === 0 ? (
            <p className="text-xs text-slate-400">No audit entries recorded yet.</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="pb-2 font-medium">Entity</th>
                  <th className="pb-2 font-medium">Action</th>
                  <th className="pb-2 font-medium">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2.5 font-mono text-emerald-300">{l.entity_type}</td>
                    <td className="py-2.5 text-white capitalize">{l.action}</td>
                    <td className="py-2.5 text-slate-400">{formatIndianDateTime(l.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
