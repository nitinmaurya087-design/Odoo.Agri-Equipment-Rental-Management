'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { Tractor, ArrowLeft } from 'lucide-react'

export function LiquidAuthShell({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children: React.ReactNode
}) {
  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#05080f] flex items-center justify-center p-4 sm:p-6">
      {/* Water / Liquid animated background droplets & ripples */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="liquid-blob absolute -top-24 -left-24 h-96 w-96 rounded-full opacity-30 blur-3xl"
          style={{
            background: 'radial-gradient(circle, #10b981 0%, #06b6d4 55%, transparent 80%)',
          }}
        />
        <div
          className="liquid-blob absolute -bottom-32 -right-20 h-[28rem] w-[28rem] rounded-full opacity-25 blur-3xl"
          style={{
            animationDelay: '3s',
            background: 'radial-gradient(circle, #06b6d4 0%, #3b82f6 55%, transparent 80%)',
          }}
        />
        <div className="liquid-ripple absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[34rem] w-[34rem] rounded-full border border-emerald-400/15" />
        <div
          className="liquid-ripple absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[24rem] w-[24rem] rounded-full border border-cyan-400/20"
          style={{ animationDelay: '1.5s' }}
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-emerald-400 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Website
          </Link>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950 shadow-lg shadow-emerald-500/20">
              <Tractor className="h-4 w-4" />
            </div>
            <span className="text-sm font-semibold tracking-tight text-white">
              KrishiFleet <span className="text-emerald-400">OS</span>
            </span>
          </div>
        </div>

        {/* Liquid-Glass Card */}
        <div className="glass-panel relative overflow-hidden rounded-3xl p-6 sm:p-8">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent" />
          <div className="mb-6">
            <h1 className="text-2xl font-semibold tracking-tight text-white">{title}</h1>
            <p className="mt-1.5 text-sm text-slate-400">{subtitle}</p>
          </div>
          {children}
        </div>
      </motion.div>
    </div>
  )
}
