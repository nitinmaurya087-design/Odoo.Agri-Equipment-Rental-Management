import Link from 'next/link'
import { Tractor, ArrowLeft, ShieldCheck, Clock, Users } from 'lucide-react'

export const metadata = {
  title: 'About Us — KrishiFleet OS',
  description: 'About KrishiFleet OS agricultural equipment rental platform for Indian farming operations.',
}

export default function AboutPage() {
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

      <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 space-y-10">
        <div>
          <h1 className="text-3xl font-bold text-white sm:text-4xl">About KrishiFleet OS</h1>
          <p className="mt-4 text-sm text-slate-400 leading-relaxed">
            KrishiFleet OS streamlines agricultural machinery rentals, farmer records, field
            scheduling, operator dispatch, diesel tracking, and GST-free invoicing for Indian farm
            service businesses.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          {[
            { icon: Clock, title: 'On-Time Dispatch', desc: 'Conflict-free scheduling ensures machines and operators arrive when needed.' },
            { icon: ShieldCheck, title: 'Transparent Billing', desc: 'Clear ₹ hourly, daily, and per-acre pricing with printable GST-free invoices.' },
            { icon: Users, title: 'Farmer-First Support', desc: 'Hindi and English reminders keep every farmer informed at every stage.' },
          ].map((item) => {
            const Icon = item.icon
            return (
              <div key={item.title} className="glass-card rounded-2xl p-5">
                <Icon className="h-6 w-6 text-emerald-400" />
                <h2 className="mt-3 text-sm font-semibold text-white">{item.title}</h2>
                <p className="mt-1.5 text-xs text-slate-400">{item.desc}</p>
              </div>
            )
          })}
        </div>

        <div className="glass-panel rounded-2xl p-6 text-xs text-slate-300 space-y-1.5">
          <p className="font-semibold text-white">KrishiFleet OS — Operations &amp; Support</p>
          <p>
            Agricultural Equipment Rental &amp; Fleet Management Platform • Bilingual EN / हिन्दी •
            Use our{' '}
            <Link href="/contact" className="text-emerald-400 underline hover:text-emerald-300">
              Contact &amp; Rental Inquiry
            </Link>{' '}
            page to request machinery availability or operator dispatch.
          </p>
        </div>
      </main>
    </div>
  )
}
