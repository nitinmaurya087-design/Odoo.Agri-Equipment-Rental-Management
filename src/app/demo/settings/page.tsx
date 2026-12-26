'use client'

import { useState } from 'react'
import { Save, ShieldCheck, Building2, UserCircle2 } from 'lucide-react'
import { useDemo } from '@/components/demo/DemoContext'
import { PageHeader, SampleNotice } from '@/components/demo/DemoUI'

const ROLES = [
  {
    role: 'Admin',
    permissions: 'Full access to fleet, farmers, bookings, billing, payouts, maintenance, reports, and settings.',
  },
  {
    role: 'Staff / Dispatcher',
    permissions: 'Manage farmers, bookings, scheduling, field jobs, and record Cash/UPI payments.',
  },
  {
    role: 'Operator',
    permissions: 'View assigned field jobs, update completion progress, and report equipment breakdowns.',
  },
]

export default function DemoSettingsPage() {
  const { settings, updateSettings } = useDemo()
  const [form, setForm] = useState(settings)

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    updateSettings(form)
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="Settings"
        subtitle="Business details, default rental pricing, GST-free billing rules, and role permissions."
      />

      <SampleNotice />

      <form onSubmit={handleSave} className="space-y-5">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Building2 className="h-4 w-4 text-emerald-600" />
            Business Profile
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Business Name</label>
              <input
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Contact Email</label>
              <input
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Support Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Language Support</label>
              <select
                value={form.languageSupport}
                onChange={(e) => setForm({ ...form, languageSupport: e.target.value as typeof form.languageSupport })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              >
                <option value="English + Hindi">English + Hindi</option>
                <option value="English">English</option>
                <option value="Hindi">Hindi</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <UserCircle2 className="h-4 w-4 text-emerald-600" />
              Default Service Rates & Billing
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={form.gstExemptAgri}
                onChange={(e) => setForm({ ...form, gstExemptAgri: e.target.checked })}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              GST-Free Agricultural Billing
            </label>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tractor + Rotavator (₹/hr)</label>
              <input
                type="number"
                value={form.tractorRotavatorRate}
                onChange={(e) => setForm({ ...form, tractorRotavatorRate: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Combine Harvester (₹/hr)</label>
              <input
                type="number"
                value={form.harvesterRate}
                onChange={(e) => setForm({ ...form, harvesterRate: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Seed Drill (₹/hr)</label>
              <input
                type="number"
                value={form.seedDrillRate}
                onChange={(e) => setForm({ ...form, seedDrillRate: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Small Tools (₹/day)</label>
              <input
                type="number"
                value={form.smallToolDailyRate}
                onChange={(e) => setForm({ ...form, smallToolDailyRate: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tool Deposit (₹)</label>
              <input
                type="number"
                value={form.smallToolDeposit}
                onChange={(e) => setForm({ ...form, smallToolDeposit: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Travel Buffer (mins)</label>
              <input
                type="number"
                value={form.defaultTravelBufferMins}
                onChange={(e) => setForm({ ...form, defaultTravelBufferMins: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <Save className="h-4 w-4" />
              Save Demo Settings
            </button>
          </div>
        </div>
      </form>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          Role & Permission Matrix
        </div>
        <div className="divide-y divide-slate-100">
          {ROLES.map((r) => (
            <div key={r.role} className="py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
              <span className="w-40 shrink-0 rounded-full bg-emerald-50 px-3 py-1 text-center text-xs font-semibold text-emerald-800 border border-emerald-200">
                {r.role}
              </span>
              <p className="text-xs text-slate-600">{r.permissions}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
