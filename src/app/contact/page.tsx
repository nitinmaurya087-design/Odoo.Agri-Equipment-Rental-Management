'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Tractor, ArrowLeft, CheckCircle2 } from 'lucide-react'

export default function ContactPage() {
  const [form, setForm] = useState({
    full_name: '',
    mobile: '',
    village: '',
    equipment_interest: 'Tractor',
    message: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    const res = await fetch('/api/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    setSubmitting(false)
    if (!res.ok) {
      const json = await res.json()
      setError(json.error || 'Could not submit inquiry.')
      return
    }
    setSubmitted(true)
  }

  return (
    <div className="min-h-screen bg-[#06090f] text-slate-100">
      <header className="border-b border-white/10 bg-[#06090f]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="inline-flex items-center gap-2 text-xs text-slate-300 hover:text-emerald-400">
            <ArrowLeft className="h-4 w-4" /> Back to Home
          </Link>
          <div className="flex items-center gap-2">
            <Tractor className="h-5 w-5 text-emerald-400" />
            <span className="text-sm font-bold text-white">KrishiFleet OS</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="glass-panel rounded-3xl p-6 sm:p-8">
          <h1 className="text-2xl font-bold text-white">Contact & Rental Inquiry</h1>
          <p className="mt-1 text-xs text-slate-400">Request machinery availability, pricing, or operator dispatch.</p>

          {submitted ? (
            <div className="mt-6 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
              <p className="mt-3 text-sm font-semibold text-white">Inquiry Received</p>
              <p className="mt-1 text-xs text-slate-300">Our operations team will contact you shortly.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
                  {error}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Full Name *"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  required
                  placeholder="Mobile Number *"
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  placeholder="Village / Taluka"
                  value={form.village}
                  onChange={(e) => setForm({ ...form, village: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-white"
                />
                <select
                  value={form.equipment_interest}
                  onChange={(e) => setForm({ ...form, equipment_interest: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3.5 py-2.5 text-xs text-white"
                >
                  <option value="Tractor">Tractor</option>
                  <option value="Harvester">Combine Harvester</option>
                  <option value="Rotavator">Rotavator</option>
                  <option value="Straw Reaper">Straw Reaper</option>
                  <option value="Small Tools">Small Tools</option>
                </select>
              </div>
              <textarea
                rows={4}
                placeholder="Field area, crop type, and preferred dates..."
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-white"
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 py-3 text-xs font-semibold text-slate-950"
              >
                {submitting ? 'Submitting...' : 'Send Rental Request'}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  )
}
