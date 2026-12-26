import Link from 'next/link'
import { Tractor, ArrowLeft, ArrowRight } from 'lucide-react'

export const metadata = {
  title: 'Our Machinery — KrishiFleet OS',
  description: 'Explore agricultural tractors, harvesters, rotavators, and small tools available for rent.',
}

const FLEET = [
  { name: '45–65 HP Tractors', unit: 'Hourly / Daily', rate: '₹650/hr', desc: 'Ploughing, haulage, and multi-implement fieldwork.' },
  { name: 'Combine Harvesters', unit: 'Per Acre', rate: '₹2,200/acre', desc: 'High-capacity wheat, paddy, and grain harvesting.' },
  { name: 'Rotavators', unit: 'Per Acre', rate: '₹900/acre', desc: 'Fine tilth and seedbed preparation.' },
  { name: 'Straw Reapers', unit: 'Per Acre', rate: '₹1,400/acre', desc: 'Efficient fodder recovery after harvesting.' },
  { name: 'Seed Drills', unit: 'Per Acre', rate: '₹700/acre', desc: 'Uniform sowing depth and spacing.' },
  { name: 'Power Sprayers & Small Tools', unit: 'Daily', rate: '₹150/day', desc: 'Knapsack sprayers, cutters, and hand accessories.' },
]

export default function MachineryPage() {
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

      <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h1 className="text-3xl font-bold text-white sm:text-4xl">Our Machinery & Rental Rates</h1>
        <p className="mt-2 text-sm text-slate-400">Indicative rental categories. Final rates depend on field conditions and distance.</p>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FLEET.map((item) => (
            <div key={item.name} className="glass-card rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <Tractor className="h-6 w-6 text-emerald-400" />
                <h2 className="mt-3 text-base font-semibold text-white">{item.name}</h2>
                <p className="mt-2 text-xs text-slate-400">{item.desc}</p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3">
                <span className="text-xs font-semibold text-emerald-300">{item.rate} ({item.unit})</span>
                <Link href="/contact" className="inline-flex items-center gap-1 text-xs text-cyan-300 hover:underline">
                  Book <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
