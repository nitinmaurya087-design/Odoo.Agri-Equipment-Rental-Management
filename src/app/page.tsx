'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {
  Tractor,
  CalendarCheck,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  MapPin,
  Wrench,
  Clock,
  Fuel,
  FileText,
  IndianRupee,
  BarChart3,
  Bell,
  Users,
  Menu,
  X,
  ChevronRight,
  Layers,
} from 'lucide-react'

const MACHINERY = [
  {
    name: 'Heavy-Duty Tractors (45–65 HP)',
    rate: 'From ₹650 / hour',
    unit: '4WD & 2WD Fleet',
    desc: 'High-torque tractors engineered for deep ploughing, rotavation, haulage, and multi-implement field operations.',
    image: '/images/hero-tractor.jpg',
  },
  {
    name: 'Precision Rotavators & Tillers',
    rate: 'From ₹900 / acre',
    unit: 'Seedbed Preparation',
    desc: 'Uniform soil pulverization and stubble mixing for wheat, sugarcane, cotton, and pulse sowing.',
    image: '/images/rotavator.jpg',
  },
]

const PLATFORM_MODULES = [
  { icon: Users, title: 'Farmers & Villages', desc: 'Complete profiles, fields in acres/hectares/bigha, and village-wise distribution.' },
  { icon: CalendarCheck, title: 'Bookings & Scheduling', desc: 'Conflict-free equipment & operator allocation with instant overlap protection.' },
  { icon: Fuel, title: 'Fuel & Maintenance', desc: 'Diesel cost per litre, L/hr consumption, servicing history, and breakdown alerts.' },
  { icon: FileText, title: 'GST-Free Invoicing', desc: 'Professional ₹ billing for completed jobs with printable PDF-ready receipts.' },
  { icon: IndianRupee, title: 'Payments & Farmer Dues', desc: 'Cash/UPI partial payments, auditable ledgers, and Hindi payment reminders.' },
  { icon: BarChart3, title: 'Analytics & Payouts', desc: 'Machine profitability, operator payouts, subsidy tracking, and Straw Reaper follow-ups.' },
]

export default function HomePage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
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
    <div className="min-h-screen bg-[#05080f] text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-50 border-b border-white/[0.07] bg-[#05080f]/80 backdrop-blur-2xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950 shadow-lg shadow-emerald-500/20">
              <Tractor className="h-5 w-5" />
            </div>
            <div className="leading-none">
              <span className="text-base font-bold tracking-tight text-white">KrishiFleet</span>
              <span className="ml-1 text-xs font-semibold text-emerald-400">OS</span>
              <p className="text-[10px] text-slate-400 mt-0.5">Agri Rental Platform</p>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-xs font-medium text-slate-300">
            <Link href="/machinery" className="hover:text-emerald-400 transition-colors">
              Machinery
            </Link>
            <a href="#platform" className="hover:text-emerald-400 transition-colors">
              Platform
            </a>
            <a href="#how-it-works" className="hover:text-emerald-400 transition-colors">
              How It Works
            </a>
            <Link href="/about" className="hover:text-emerald-400 transition-colors">
              About
            </Link>
            <Link href="/contact" className="hover:text-emerald-400 transition-colors">
              Contact
            </Link>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <Link
              href="/demo"
              className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition"
            >
              Live Demo
            </Link>
            <Link
              href="/login"
              className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.08] transition"
            >
              Sign In
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-4 py-2 text-xs font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 hover:brightness-110 transition"
            >
              Launch Dashboard
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <button
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-200 md:hidden"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-white/10 bg-[#080d18] px-4 py-4 space-y-3 md:hidden">
            <div className="flex flex-col gap-2 text-sm text-slate-300">
              <Link href="/machinery" onClick={() => setMobileMenuOpen(false)} className="py-1.5">Machinery</Link>
              <a href="#platform" onClick={() => setMobileMenuOpen(false)} className="py-1.5">Platform</a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="py-1.5">How It Works</a>
              <Link href="/about" onClick={() => setMobileMenuOpen(false)} className="py-1.5">About</Link>
              <Link href="/contact" onClick={() => setMobileMenuOpen(false)} className="py-1.5">Contact</Link>
            </div>
            <div className="flex gap-2 pt-2 border-t border-white/10">
              <Link href="/demo" onClick={() => setMobileMenuOpen(false)} className="flex-1 text-center rounded-xl border border-emerald-500/35 bg-emerald-500/10 py-2.5 text-xs font-semibold text-emerald-300">Live Demo</Link>
              <Link href="/login" className="flex-1 text-center rounded-xl border border-white/10 bg-white/5 py-2.5 text-xs font-medium text-white">Sign In</Link>
              <Link href="/signup" className="flex-1 text-center rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950">Get Started</Link>
            </div>
          </div>
        )}
      </header>

      {/* Editorial Hero Section with Generated Photography */}
      <section className="relative overflow-hidden border-b border-white/[0.06]">
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6 relative z-10">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Enterprise Agri-Machinery Rental OS
              </div>
              <h1 className="mt-6 text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
                Precision Fleet Operations for{' '}
                <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent">
                  Modern Indian Agriculture
                </span>
              </h1>
              <p className="mt-5 max-w-xl text-base text-slate-400 leading-relaxed">
                Manage tractors, harvesters, rotavators, operators, diesel expenses, and GST-free
                farmer billing from one unified command center. Built for real Indian farm
                workflows in ₹, acres, hectares, and bigha.
              </p>

              <div className="mt-8 flex flex-wrap gap-3.5">
                <Link
                  href="/demo"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-6 py-3.5 text-sm font-semibold text-slate-950 shadow-xl shadow-emerald-500/20 hover:brightness-110 transition"
                >
                  Explore Live Demo <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3.5 text-sm font-medium text-white hover:bg-white/[0.08] transition"
                >
                  Admin Sign In
                </Link>
              </div>

              <div className="mt-10 grid grid-cols-3 gap-4 border-t border-white/10 pt-6">
                <div>
                  <p className="text-xl font-bold text-white">17</p>
                  <p className="text-[11px] text-slate-400">Integrated Modules</p>
                </div>
                <div>
                  <p className="text-xl font-bold text-emerald-400">GST-Free</p>
                  <p className="text-[11px] text-slate-400">Agri Service Billing</p>
                </div>
                <div>
                  <p className="text-xl font-bold text-white">₹ / Hr</p>
                  <p className="text-[11px] text-slate-400">Flexible Unit Rates</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="glass-panel relative overflow-hidden rounded-3xl p-2">
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl">
                  <Image
                    src="/images/hero-tractor.jpg"
                    alt="Modern heavy-duty agricultural tractor operating in Indian farmland at dusk"
                    fill
                    priority
                    className="object-cover"
                    sizes="(max-width: 1024px) 100vw, 50vw"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#05080f]/80 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
                    <div className="rounded-xl border border-white/15 bg-[#05080f]/75 px-3.5 py-2 backdrop-blur-md">
                      <p className="text-[10px] uppercase tracking-wider text-emerald-300 font-semibold">Live Dispatch System</p>
                      <p className="text-xs font-medium text-white">Conflict-Free Fleet Scheduling</p>
                    </div>
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3 py-1.5 backdrop-blur-md text-[11px] font-semibold text-emerald-200">
                      Hindi & English Ready
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Machinery Showcase */}
      <section id="machinery" className="py-20 bg-grid border-b border-white/[0.06]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">Equipment Fleet</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">
                Field-Ready Agricultural Machinery
              </h2>
            </div>
            <Link
              href="/machinery"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
            >
              View full machinery catalog <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {MACHINERY.map((item) => (
              <div key={item.name} className="glass-card overflow-hidden rounded-3xl group">
                <div className="relative h-64 w-full overflow-hidden">
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    sizes="(max-width: 768px) 100vw, 50vw"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#05080f] via-[#05080f]/20 to-transparent" />
                  <span className="absolute top-4 left-4 rounded-full border border-white/15 bg-[#05080f]/75 px-3 py-1 text-[11px] font-medium text-emerald-300 backdrop-blur-md">
                    {item.unit}
                  </span>
                </div>
                <div className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="text-lg font-semibold text-white">{item.name}</h3>
                    <span className="shrink-0 text-xs font-bold text-emerald-400">{item.rate}</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-400 leading-relaxed">{item.desc}</p>
                  <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-300">
                      <ShieldCheck className="h-4 w-4 text-emerald-400" /> Trained Operator Included
                    </span>
                    <a href="#contact" className="text-xs font-semibold text-cyan-300 hover:text-cyan-200">
                      Request Booking →
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 17-Module Platform Capabilities */}
      <section id="platform" className="py-20 border-b border-white/[0.06]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">One Connected System</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">
              Built for Every Stage of Rental Operations
            </h2>
            <p className="mt-3 text-sm text-slate-400">
              From farmer onboarding and village-wise scheduling to fuel tracking, GST-free billing,
              operator payouts, and subsidy claims.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PLATFORM_MODULES.map((mod) => {
              const Icon = mod.icon
              return (
                <div key={mod.title} className="glass-card rounded-2xl p-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/10 border border-emerald-500/20 text-emerald-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-white">{mod.title}</h3>
                  <p className="mt-2 text-xs text-slate-400 leading-relaxed">{mod.desc}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 border-b border-white/[0.06]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight text-white">How Machinery Rental Works</h2>
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: MapPin, step: '01', title: 'Select Village & Field', desc: 'Specify plot location and area in acres, hectares, bigha, or guntha.' },
              { icon: Layers, step: '02', title: 'Reserve Equipment', desc: 'Choose tractor, harvester, rotavator, or small tools with no double-booking.' },
              { icon: Clock, step: '03', title: 'Operator Dispatched', desc: 'Experienced operator arrives on schedule with serviced machinery.' },
              { icon: Bell, step: '04', title: 'Track & Settle Dues', desc: 'Receive transparent GST-free ₹ invoices and Hindi payment reminders.' },
            ].map((item) => {
              const Icon = item.icon
              return (
                <div key={item.step} className="glass-card rounded-2xl p-6">
                  <div className="flex items-center justify-between">
                    <Icon className="h-5 w-5 text-emerald-400" />
                    <span className="font-mono text-xs text-slate-500">{item.step}</span>
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-white">{item.title}</h3>
                  <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Rental Inquiry Section */}
      <section id="contact" className="py-20">
        <div className="mx-auto max-w-2xl px-4 sm:px-6">
          <div className="glass-panel rounded-3xl p-6 sm:p-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">Get Started</p>
            <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">Request Equipment Rental</h2>
            <p className="mt-2 text-xs text-slate-400">
              Submit your requirement directly into the KrishiFleet OS inquiry queue.
            </p>

            {submitted ? (
              <div className="mt-6 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
                <p className="mt-3 text-sm font-semibold text-white">Inquiry Received</p>
                <p className="mt-1 text-xs text-slate-300">
                  Our operations team will contact you shortly to confirm availability and pricing.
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
                    placeholder="Full Name *"
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400/50 focus:outline-none"
                  />
                  <input
                    required
                    placeholder="Mobile Number *"
                    value={form.mobile}
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400/50 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    placeholder="Village / Taluka"
                    value={form.village}
                    onChange={(e) => setForm({ ...form, village: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400/50 focus:outline-none"
                  />
                  <select
                    value={form.equipment_interest}
                    onChange={(e) => setForm({ ...form, equipment_interest: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3.5 py-2.5 text-xs text-white focus:border-emerald-400/50 focus:outline-none"
                  >
                    <option value="Tractor">Tractor</option>
                    <option value="Harvester">Combine Harvester</option>
                    <option value="Rotavator">Rotavator</option>
                    <option value="Straw Reaper">Straw Reaper</option>
                    <option value="Small Tools">Small Tools</option>
                  </select>
                </div>
                <textarea
                  rows={3}
                  placeholder="Field area, crop type, and preferred dates..."
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400/50 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 py-3 text-xs font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 hover:brightness-110 disabled:opacity-60 transition"
                >
                  {submitting ? 'Submitting...' : 'Submit Rental Request'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Enterprise Footer */}
      <footer className="border-t border-white/[0.07] bg-[#04060b] py-12 text-xs text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <Wrench className="h-4 w-4 text-emerald-400" />
            <span className="font-semibold text-white">KrishiFleet OS</span>
            <span>— Agricultural Equipment Rental Management</span>
          </div>
          <div className="flex flex-wrap gap-5">
            <Link href="/demo" className="font-semibold text-emerald-400 hover:text-emerald-300">Live Demo</Link>
            <Link href="/about" className="hover:text-emerald-400">About</Link>
            <Link href="/machinery" className="hover:text-emerald-400">Machinery</Link>
            <Link href="/contact" className="hover:text-emerald-400">Contact</Link>
            <Link href="/login" className="hover:text-emerald-400">Admin Login</Link>
          </div>
        </div>
        <div className="mx-auto mt-6 max-w-7xl px-4 text-[11px] text-slate-500 sm:px-6 lg:px-8">
          Contact details configurable via deployment settings.
        </div>
      </footer>
    </div>
  )
}
