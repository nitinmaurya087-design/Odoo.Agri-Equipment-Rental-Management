'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Tractor, ArrowLeft, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react'
import { LanguageSwitcher } from '@/components/i18n/LanguageSwitcher'

export default function ContactPage() {
  const [form, setForm] = useState({
    full_name: '',
    mobile: '',
    village: '',
    equipment_interest: 'Tractor',
    message: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [referenceId, setReferenceId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (submitting) return
    setError(null)

    const cleanMobile = form.mobile.replace(/[\s-]/g, '')
    if (!/^(?:\+91)?[6-9]\d{9}$/.test(cleanMobile)) {
      setError('Please enter a valid 10-digit Indian mobile number.')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(json.error || 'Could not submit inquiry right now. Please try again shortly.')
        return
      }
      setReferenceId(String(json.data?.id || 'RECEIVED'))
    } catch {
      setError('Network error while submitting inquiry. Your form values are preserved — please retry.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#06090f] text-slate-100">
      <header className="border-b border-white/10 bg-[#06090f]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" className="inline-flex items-center gap-2 text-xs text-slate-300 hover:text-emerald-400">
            <ArrowLeft className="h-4 w-4" /> Back to Home
          </Link>
          <div className="flex items-center gap-3">
            <LanguageSwitcher variant="dark" />
            <div className="hidden sm:flex items-center gap-2">
              <Tractor className="h-5 w-5 text-emerald-400" />
              <span className="text-sm font-bold text-white">KrishiFleet OS</span>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="glass-panel rounded-3xl p-6 sm:p-8">
          <h1 className="text-2xl font-bold text-white">Contact &amp; Rental Inquiry</h1>
          <p className="mt-1 text-xs text-slate-400">
            Request machinery availability, pricing, or operator dispatch.
          </p>

          {referenceId ? (
            <div className="mt-6 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
              <p className="mt-3 text-sm font-semibold text-white">Inquiry Received</p>
              <p className="mt-1 text-xs text-slate-300">
                Reference ID: <span className="font-mono font-semibold text-emerald-300">{referenceId}</span>
              </p>
              <p className="mt-1 text-xs text-slate-400">Our operations team will contact you shortly.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="inq-name" className="mb-1 block text-[11px] font-medium text-slate-300">
                    Full Name *
                  </label>
                  <input
                    id="inq-name"
                    required
                    minLength={2}
                    placeholder="e.g. Rajesh Kumar"
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-white focus:border-emerald-400/60 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="inq-mobile" className="mb-1 block text-[11px] font-medium text-slate-300">
                    Mobile Number *
                  </label>
                  <input
                    id="inq-mobile"
                    type="tel"
                    required
                    placeholder="10-digit Indian mobile"
                    value={form.mobile}
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-white focus:border-emerald-400/60 focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="inq-village" className="mb-1 block text-[11px] font-medium text-slate-300">
                    Village / Taluka
                  </label>
                  <input
                    id="inq-village"
                    placeholder="Village / Taluka"
                    value={form.village}
                    onChange={(e) => setForm({ ...form, village: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-white focus:border-emerald-400/60 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="inq-equipment" className="mb-1 block text-[11px] font-medium text-slate-300">
                    Machinery Type
                  </label>
                  <select
                    id="inq-equipment"
                    value={form.equipment_interest}
                    onChange={(e) => setForm({ ...form, equipment_interest: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3.5 py-2.5 text-xs text-white focus:border-emerald-400/60 focus:outline-none"
                  >
                    <option value="Tractor">Tractor</option>
                    <option value="Combine Harvester">Combine Harvester</option>
                    <option value="Rotavator">Rotavator</option>
                    <option value="Seed Drill">Seed Drill</option>
                    <option value="Straw Reaper">Straw Reaper</option>
                    <option value="Small Tools">Small Tools</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="inq-message" className="mb-1 block text-[11px] font-medium text-slate-300">
                  Service Requirement
                </label>
                <textarea
                  id="inq-message"
                  rows={4}
                  placeholder="Field area, crop type, and preferred dates..."
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-white focus:border-emerald-400/60 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 py-3 text-xs font-semibold text-slate-950 disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {submitting ? 'Submitting...' : 'Send Rental Request'}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  )
}
