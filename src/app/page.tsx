'use client'

import Link from 'next/link'
import { Tractor } from 'lucide-react'
import { ParallaxHero } from '@/components/ui/parallax-scrolling'
import { LanguageSwitcher } from '@/components/i18n/LanguageSwitcher'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#05080f] text-slate-100">
      {/* Clean Minimal Top Navbar */}
      <header className="sticky top-0 z-50 border-b border-white/[0.07] bg-[#05080f]/80 backdrop-blur-2xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950 shadow-lg shadow-emerald-500/20">
              <Tractor className="h-5 w-5" />
            </div>
            <div className="leading-none">
              <span className="text-base font-bold tracking-tight text-white">KrishiFleet</span>
              <span className="ml-1 text-xs font-semibold text-emerald-400">OS</span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher variant="dark" />
            <Link
              href="/demo"
              className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 sm:px-4 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition whitespace-nowrap"
            >
              Live Demo
            </Link>
            <Link
              href="/login"
              className="rounded-xl border border-white/10 bg-white/[0.04] px-3 sm:px-4 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.08] transition whitespace-nowrap"
            >
              Sign In
            </Link>
          </div>
        </div>
      </header>

      {/* Focused 3-Section Flow:
          1. Krishi Fleet OS Hero
          2. Hindi + English Interactive Demo Video Walkthrough
          3. Krishi Fleet + Logo + Explore Live Demo + Admin Sign In */}
      <ParallaxHero />
    </div>
  )
}
