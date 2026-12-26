'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Tractor,
  CalendarCheck,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  MapPin,
  Wrench,
  Clock,
} from 'lucide-react'
import { Tractor3DShowcase } from '@/components/three/Tractor3DShowcase'

const MACHINERY = [
  {
    name: 'Heavy-Duty Tractors (45–65 HP)',
    rate: 'From ₹650 / hour',
    desc: '4WD and 2WD tractors for ploughing, haulage, and rotavator operations.',
  },
  {
    name: 'Combine Harvesters',
    rate: 'From ₹2,200 / acre',
    desc: 'High-efficiency grain harvesting with minimal crop loss.',
  },
  {
    name: 'Rotavators & Cultivators',
    rate: 'From ₹900 / acre',
    desc: 'Precision seedbed preparation for wheat, sugarcane, and pulses.',
  },
  {
    name: 'Sprayers & Small Tools',
    rate: 'From ₹150 / day',
    desc: 'Power sprayers, seed drills, and hand tools available for daily rental.',
  },
]

export default function HomePage() {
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

  async function handleInquiry(e: React.FormEvent) {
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
      {/* Public Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#06090f]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950">
              <Tractor className="h-5 w-5" />
            </div>
            <span className="text-base font-bold tracking-tight text-white">
              KrishiFleet <span className="text-emerald-400">OS</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-slate-300">
            <Link href="/machinery" className="hover:text-emerald-400 transition">
              Machinery
            </Link>
            <Link href="/about" className="hover:text-emerald-400 transition">
              About Us
            </Link>
            <a href="#how-it-works" className="hover:text-emerald-400 transition">
              How It Works
            </a>
            <Link href="/contact" className="hover:text-emerald-400 transition">
              Contact
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-white hover:bg-white/10 transition"
            >
              Login
            </Link>
            <Link
              href="/signup"
              className="rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 hover:opacity-95 transition"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden py-16 sm:py-24">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
              Modern Agricultural Machinery Rentals
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl leading-tight">
              Powering Indian Farms with{' '}
              <span className="bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
                On-Demand Machinery
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-base text-slate-400 leading-relaxed">
              Book tractors, harvesters, rotavators, and agricultural tools by the hour, day, or
              acre. Transparent ₹ pricing, trained operators, and reliable field scheduling.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#contact"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-6 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20"
              >
                Book Equipment <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-6 py-3 text-sm font-medium text-white hover:bg-white/10"
              >
                Staff & Admin Portal
              </Link>
            </div>
          </div>

          <div className="glass-panel rounded-3xl p-6">
            <Tractor3DShowcase className="h-80 w-full" />
          </div>
        </div>
      </section>

      {/* Machinery Showcase */}
      <section id="machinery" className="py-16 border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-2xl font-bold text-white sm:text-3xl">Our Machinery & Services</h2>
          <p className="mt-2 text-sm text-slate-400">
            Well-maintained agricultural equipment ready for immediate field deployment.
          </p>
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {MACHINERY.map((item) => (
              <div key={item.name} className="glass-card rounded-2xl p-5 flex flex-col justify-between">
                <div>
                  <Tractor className="h-6 w-6 text-emerald-400" />
                  <h3 className="mt-4 text-base font-semibold text-white">{item.name}</h3>
                  <p className="mt-2 text-xs text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
                <p className="mt-4 text-xs font-semibold text-emerald-300">{item.rate}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-16 border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-2xl font-bold text-white sm:text-3xl">How Rental Works</h2>
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: MapPin, title: '1. Select Field & Village', desc: 'Share your village and plot area in acres, hectares, or bigha.' },
              { icon: CalendarCheck, title: '2. Choose Machinery', desc: 'Pick the right tractor, harvester, or tool for your crop stage.' },
              { icon: Clock, title: '3. Operator Dispatched', desc: 'Verified operator arrives on time with well-serviced equipment.' },
              { icon: ShieldCheck, title: '4. Transparent Billing', desc: 'Clear ₹ receipts with advance and balance tracking.' },
            ].map((step) => {
              const Icon = step.icon
              return (
                <div key={step.title} className="glass-card rounded-2xl p-5">
                  <Icon className="h-6 w-6 text-cyan-400" />
                  <h3 className="mt-3 text-sm font-semibold text-white">{step.title}</h3>
                  <p className="mt-1.5 text-xs text-slate-400">{step.desc}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Contact / Inquiry Form */}
      <section id="contact" className="py-16 border-t border-white/10">
        <div className="mx-auto max-w-2xl px-4 sm:px-6">
          <div className="glass-panel rounded-3xl p-6 sm:p-8">
            <h2 className="text-2xl font-bold text-white">Request Equipment Rental</h2>
            <p className="mt-1 text-xs text-slate-400">
              Submit your requirement and our operations team will contact you.
            </p>

            {submitted ? (
              <div className="mt-6 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
                <p className="mt-3 text-sm font-semibold text-white">Inquiry Received</p>
                <p className="mt-1 text-xs text-slate-300">
                  Our team will call you shortly to confirm availability and pricing.
                </p>
              </div>
            ) : (
              <form onSubmit={handleInquiry} className="mt-6 space-y-4">
                {error && (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
                    {error}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="Your Full Name *"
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
                    <option value="Small Tools">Small Tools</option>
                  </select>
                </div>
                <textarea
                  rows={3}
                  placeholder="Field area, crop, and preferred date..."
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-white"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 py-3 text-xs font-semibold text-slate-950"
                >
                  {submitting ? 'Submitting...' : 'Submit Rental Request'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 py-10 text-xs text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <Wrench className="h-4 w-4 text-emerald-400" />
            <span>KrishiFleet OS — Agri Equipment Rental Management</span>
          </div>
          <p>
            [Editable Business Address Placeholder] • [Editable Phone Placeholder] •{' '}
            [Editable Email Placeholder]
          </p>
        </div>
      </footer>
    </div>
  )
}
