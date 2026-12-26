'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Users,
  Tractor,
  CalendarCheck,
  HardHat,
  ReceiptIndianRupee,
  Wrench,
  BarChart3,
  Settings,
  Menu,
  X,
  RotateCcw,
  LogIn,
  HelpCircle,
  Bell,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react'
import { useDemo } from '@/components/demo/DemoContext'
import { DemoModal, ToastBanner } from '@/components/demo/DemoUI'

const NAV_ITEMS = [
  { href: '/demo', label: 'Overview', icon: LayoutDashboard },
  { href: '/demo/farmers', label: 'Farmers', icon: Users },
  { href: '/demo/equipment', label: 'Equipment', icon: Tractor },
  { href: '/demo/bookings', label: 'Bookings', icon: CalendarCheck },
  { href: '/demo/operators', label: 'Operators & Jobs', icon: HardHat },
  { href: '/demo/billing', label: 'Billing & Payments', icon: ReceiptIndianRupee },
  { href: '/demo/maintenance', label: 'Maintenance', icon: Wrench },
  { href: '/demo/reports', label: 'Reports', icon: BarChart3 },
  { href: '/demo/settings', label: 'Settings', icon: Settings },
]

const WORKFLOW_STEPS = [
  { step: '1', title: 'Register Farmer', desc: 'Store village, mobile, land size in acres/bigha, and crop details.' },
  { step: '2', title: 'Manage Fleet', desc: 'Track tractors, harvesters, rotavators, small tools, rates, and service status.' },
  { step: '3', title: 'Create Booking', desc: 'Select farmer & equipment with automatic conflict & maintenance checks.' },
  { step: '4', title: 'Assign Operator & Job', desc: 'Dispatch trained operator, log field hours/area, and mark job completed.' },
  { step: '5', title: 'GST-Free Billing', desc: 'Generate transparent ₹ agricultural invoices and track Cash/UPI payments.' },
  { step: '6', title: 'Maintenance & Reports', desc: 'Log breakdowns, monitor utilization, pending dues, and export CSV reports.' },
]

export function DemoShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const { resetDemoData, toast, clearToast, activities } = useDemo()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [workflowOpen, setWorkflowOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)

  return (
    <div className="min-h-screen bg-[#f4f7f5] text-slate-900 flex flex-col">
      {/* Explicit DEMO MODE Banner */}
      <div className="sticky top-0 z-40 border-b border-emerald-700/20 bg-emerald-900 text-white">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-950">
              <ShieldAlert className="h-3 w-3" />
              DEMO MODE — Sample Data
            </span>
            <span className="hidden sm:inline text-emerald-100 truncate">
              Interactive preview using clearly labelled sample Indian agri-rental records. No live database is modified.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setWorkflowOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-white/20 transition"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span className="hidden md:inline">How It Works</span>
            </button>
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-white/20 transition"
              title="Reset sample data"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Reset</span>
            </button>
            <Link
              href="/login"
              className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-50 transition"
            >
              <LogIn className="h-3.5 w-3.5" />
              Sign In
            </Link>
          </div>
        </div>
      </div>

      <div className="flex flex-1 min-h-0">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:shrink-0 border-r border-slate-200 bg-white">
          <div className="flex h-16 items-center gap-2.5 border-b border-slate-100 px-5">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
                <Tractor className="h-5 w-5" />
              </div>
              <div className="leading-tight">
                <p className="text-sm font-bold text-slate-900">
                  KrishiFleet <span className="text-emerald-600">OS</span>
                </p>
                <p className="text-[11px] text-slate-500">Dharti Agri Rentals</p>
              </div>
            </Link>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
            <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Operations Platform
            </p>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              const active =
                item.href === '/demo' ? pathname === '/demo' : pathname.startsWith(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    active
                      ? 'bg-emerald-50 text-emerald-700 shadow-2xs ring-1 ring-emerald-200/70'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? 'text-emerald-600' : 'text-slate-400'}`} />
                  {item.label}
                </Link>
              )
            })}
          </nav>

          <div className="border-t border-slate-100 p-4 space-y-3">
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-3">
              <p className="text-xs font-semibold text-emerald-900">Presentation Guide</p>
              <p className="mt-1 text-[11px] text-emerald-700 leading-relaxed">
                Explore all 8 core modules with realistic sample data before connecting live Neon credentials.
              </p>
              <button
                type="button"
                onClick={() => setWorkflowOpen(true)}
                className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 hover:underline"
              >
                View Workflow <ArrowRight className="h-3 w-3" />
              </button>
            </div>
            <Link
              href="/"
              className="block rounded-xl border border-slate-200 px-3 py-2 text-center text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            >
              ← Back to Website
            </Link>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
              onClick={() => setSidebarOpen(false)}
            />
            <aside className="relative flex w-72 max-w-[85vw] flex-col bg-white shadow-2xl">
              <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-white">
                    <Tractor className="h-4 w-4" />
                  </div>
                  <span className="text-sm font-bold text-slate-900">
                    KrishiFleet <span className="text-emerald-600">OS</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                  aria-label="Close navigation"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon
                  const active =
                    item.href === '/demo' ? pathname === '/demo' : pathname.startsWith(item.href)
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                        active
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <Icon className={`h-4 w-4 ${active ? 'text-emerald-600' : 'text-slate-400'}`} />
                      {item.label}
                    </Link>
                  )
                })}
              </nav>
            </aside>
          </div>
        )}

        {/* Main Content */}
        <div className="flex flex-1 flex-col min-w-0">
          <header className="sticky top-[40px] sm:top-[36px] z-30 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 lg:hidden"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              <span className="text-xs font-medium text-slate-500">
                Dharti Agri Rentals · <span className="text-emerald-700 font-semibold">Interactive Demo</span>
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  className="relative rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-emerald-500" />
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                      <p className="text-xs font-semibold text-slate-900">Recent Sample Alerts</p>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-[11px] text-slate-500 hover:text-slate-700"
                      >
                        Close
                      </button>
                    </div>
                    <div className="mt-2 space-y-2 max-h-60 overflow-y-auto">
                      {activities.slice(0, 4).map((act) => (
                        <div key={act.id} className="rounded-xl bg-slate-50 p-2.5">
                          <p className="text-xs font-semibold text-slate-800">{act.title}</p>
                          <p className="mt-0.5 text-[11px] text-slate-500">{act.detail}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="hidden sm:flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white">
                  DA
                </div>
                <div className="leading-none">
                  <p className="text-xs font-semibold text-slate-800">Demo Admin</p>
                  <p className="text-[10px] text-slate-500">Read-Only Preview</p>
                </div>
              </div>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
            {children}
          </main>
        </div>
      </div>

      {/* How It Works Modal */}
      <DemoModal
        open={workflowOpen}
        title="How KrishiFleet OS Works"
        subtitle="End-to-end agricultural equipment rental workflow"
        onClose={() => setWorkflowOpen(false)}
      >
        <div className="space-y-3">
          {WORKFLOW_STEPS.map((s) => (
            <div key={s.step} className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                {s.step}
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-900">{s.title}</p>
                <p className="mt-0.5 text-xs text-slate-600">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </DemoModal>

      <ToastBanner message={toast} onClose={clearToast} />
    </div>
  )
}
