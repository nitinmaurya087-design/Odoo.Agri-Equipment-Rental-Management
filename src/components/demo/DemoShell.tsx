'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import {
  Tractor,
  Settings,
  Bell,
  Sun,
  Moon,
  RotateCcw,
  HelpCircle,
  Palette,
  LogIn,
  MoreHorizontal,
  X,
  ArrowRight,
  LayoutGrid,
  CalendarCheck,
  Compass,
  ShieldAlert,
} from 'lucide-react'
import { useDemo } from '@/components/demo/DemoContext'
import { useLanguage } from '@/components/i18n/LanguageProvider'
import { LanguageSwitcher } from '@/components/i18n/LanguageSwitcher'
import type { TranslationKey } from '@/lib/i18n'
import { DemoModal, ToastBanner } from '@/components/demo/DemoUI'
import {
  CORBEL_STYLE,
  EXPO,
  BACK,
  Odometer,
  PillNavTabs,
  RiseTitle,
  type CorbelPalette,
  type CorbelTheme,
  type PillNavItem,
} from '@/components/demo/CorbelPrimitives'

const PRIMARY_TAB_KEYS: { href: string; key: TranslationKey }[] = [
  { href: '/demo', key: 'nav.overview' },
  { href: '/demo/bookings', key: 'nav.bookings' },
  { href: '/demo/equipment', key: 'nav.equipment' },
  { href: '/demo/farmers', key: 'nav.farmers' },
  { href: '/demo/operators', key: 'nav.operators' },
  { href: '/demo/billing', key: 'nav.billing' },
  { href: '/demo/maintenance', key: 'nav.maintenance' },
  { href: '/demo/map', key: 'nav.map' },
  { href: '/demo/reports', key: 'nav.reports' },
]

const PAGE_TITLE_KEYS: Record<string, TranslationKey> = {
  '/demo': 'nav.dashboard',
  '/demo/farmers': 'nav.farmers',
  '/demo/equipment': 'nav.equipment',
  '/demo/bookings': 'nav.bookings',
  '/demo/operators': 'nav.jobs',
  '/demo/billing': 'invoice.title',
  '/demo/maintenance': 'nav.maintenance',
  '/demo/map': 'map.title',
  '/demo/reports': 'nav.reports',
  '/demo/settings': 'nav.settings',
}

const PALETTES: CorbelPalette[] = ['sage', 'mono', 'pastel', 'ocean']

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
  const router = useRouter()
  const { t } = useLanguage()
  const { resetDemoData, toast, clearToast, activities, bookings, equipment } = useDemo()

  const [theme, setTheme] = useState<CorbelTheme>('light')
  const [palette, setPalette] = useState<CorbelPalette>('sage')
  const [bellOpen, setBellOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [workflowOpen, setWorkflowOpen] = useState(false)

  const activeBookingsCount = bookings.filter(
    (b) => b.status === 'Confirmed' || b.status === 'In Progress' || b.status === 'Pending'
  ).length
  const liveFleet = equipment.filter((e) => e.status === 'Booked').length + activeBookingsCount

  const tabsWithCounts: PillNavItem[] = PRIMARY_TAB_KEYS.map((item) => ({
    href: item.href,
    label: t(item.key),
    ...(item.href === '/demo/bookings' ? { count: activeBookingsCount } : {}),
  }))

  const activeHref =
    PRIMARY_TAB_KEYS.find((tab) => (tab.href === '/demo' ? pathname === '/demo' : pathname.startsWith(tab.href)))?.href ||
    '/demo'

  const pageTitle = t(PAGE_TITLE_KEYS[pathname] || 'nav.dashboard')

  function cyclePalette() {
    setPalette((curr) => {
      const idx = PALETTES.indexOf(curr)
      return PALETTES[(idx + 1) % PALETTES.length]
    })
  }

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-theme={theme}
        data-palette={palette}
        className="cb relative isolate min-h-screen w-full overflow-x-clip"
      >
        <style>{CORBEL_STYLE}</style>
        <div className="cb-mesh pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>

        <div className="relative mx-auto flex min-h-screen w-full max-w-[100rem] flex-col">
          {/* Floating Pill Dock: left on lg+, bottom on mobile */}
          <div className="fixed inset-x-0 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 flex justify-center lg:bottom-0 lg:left-5 lg:right-auto lg:top-0 lg:items-center">
            <motion.nav
              aria-label="Tools and settings"
              className="relative flex items-center gap-1 rounded-full bg-[var(--cb-dock)] p-1.5 text-[var(--cb-on-dock)] shadow-[0_20px_40px_-18px_rgba(10,20,30,.5)] lg:flex-col lg:p-2"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.65, ease: EXPO, delay: 0.08 }}
            >
              <Link
                href="/demo"
                aria-label="Dashboard"
                aria-current={pathname === '/demo' ? 'page' : undefined}
                className="cb-dock-btn lg:hidden"
              >
                <LayoutGrid size={18} />
              </Link>
              <Link
                href="/demo/bookings"
                aria-label="Bookings"
                aria-current={pathname.startsWith('/demo/bookings') ? 'page' : undefined}
                className="cb-dock-btn lg:hidden"
              >
                <CalendarCheck size={18} />
                {activeBookingsCount > 0 && (
                  <span className="absolute right-0.5 top-0.5 h-[16px] min-w-[16px] rounded-full bg-[var(--cb-coral)] px-1 text-center text-[10px] font-bold leading-[16px] text-[#14202a]">
                    {activeBookingsCount}
                  </span>
                )}
              </Link>
              <Link
                href="/demo/map"
                aria-label="Fleet GPS Map"
                aria-current={pathname.startsWith('/demo/map') ? 'page' : undefined}
                className="cb-dock-btn"
              >
                <Compass size={18} />
                <span className="cb-tipr">GPS Map</span>
              </Link>

              <Link
                href="/demo/settings"
                aria-label="Settings"
                aria-current={pathname.startsWith('/demo/settings') ? 'page' : undefined}
                className="cb-dock-btn max-lg:hidden"
              >
                <Settings size={18} />
                <span className="cb-tipr">Settings</span>
              </Link>
              <button
                type="button"
                onClick={() => setWorkflowOpen(true)}
                aria-label="How KrishiFleet Works"
                className="cb-dock-btn max-lg:hidden"
              >
                <HelpCircle size={18} />
                <span className="cb-tipr">How It Works</span>
              </button>
              <button
                type="button"
                onClick={resetDemoData}
                aria-label="Reset sample data"
                className="cb-dock-btn max-lg:hidden"
              >
                <RotateCcw size={18} />
                <span className="cb-tipr">Reset Demo Data</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setBellOpen(false)
                  setMoreOpen((v) => !v)
                }}
                aria-label="More pages"
                aria-expanded={moreOpen}
                className="cb-dock-btn lg:hidden"
              >
                <MoreHorizontal size={18} />
              </button>

              <span className="mx-1 my-2 w-px bg-white/15 lg:mx-2.5 lg:my-1 lg:h-px lg:w-auto" aria-hidden="true" />

              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false)
                  setBellOpen((v) => !v)
                }}
                aria-label="Notifications"
                aria-expanded={bellOpen}
                className="cb-dock-btn"
              >
                <Bell size={18} />
                <span className="absolute right-[11px] top-[10px] h-2 w-2 rounded-full bg-[var(--cb-down)] shadow-[0_0_0_2px_var(--cb-dock)]" />
                <span className="cb-tipr">Notifications</span>
              </button>

              <button
                type="button"
                onClick={cyclePalette}
                aria-label={`Change palette (${palette})`}
                className="cb-dock-btn max-lg:hidden"
              >
                <Palette size={18} />
                <span className="cb-tipr capitalize">Palette: {palette}</span>
              </button>

              <button
                type="button"
                onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
                aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                className="cb-dock-btn"
              >
                {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
                <span className="cb-tipr">{theme === 'dark' ? 'Light theme' : 'Dark theme'}</span>
              </button>

              {/* Notifications Popover */}
              <AnimatePresence>
                {bellOpen && (
                  <div className="absolute bottom-[calc(100%+12px)] left-1/2 w-[min(340px,calc(100vw-24px))] -translate-x-1/2 lg:bottom-auto lg:left-[calc(100%+14px)] lg:top-1/2 lg:translate-x-0 lg:-translate-y-1/2">
                    <motion.div
                      role="dialog"
                      aria-label="Notifications"
                      className="cb-float overflow-hidden rounded-[22px] text-[var(--cb-text)]"
                      initial={{ opacity: 0, scale: 0.95, y: 8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96, y: 4 }}
                      transition={{ duration: 0.25, ease: BACK }}
                    >
                      <div className="flex items-center justify-between border-b border-[var(--cb-line)] px-4 py-3">
                        <b className="text-sm font-bold">Sample Alerts</b>
                        <button
                          type="button"
                          onClick={() => setBellOpen(false)}
                          className="text-xs font-semibold text-[var(--cb-primary-ink)] hover:underline"
                        >
                          Close
                        </button>
                      </div>
                      <ul className="divide-y divide-[var(--cb-line)]">
                        {activities.slice(0, 4).map((act) => (
                          <li key={act.id} className="px-4 py-3">
                            <p className="text-xs font-semibold">{act.title}</p>
                            <p className="mt-0.5 text-[11px] cb-faint">{act.detail}</p>
                          </li>
                        ))}
                      </ul>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
            </motion.nav>
          </div>

          {/* Top Bar */}
          <motion.header
            className="flex flex-col gap-3 px-4 pb-3 pt-4 sm:px-6 lg:pb-4 lg:pl-[96px] lg:pr-7 lg:pt-5"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EXPO }}
          >
            <div className="flex w-full items-center justify-between gap-2 sm:gap-4">
              <Link
                href="/demo"
                className="inline-flex shrink-0 items-center gap-2 sm:gap-2.5 rounded-[14px] whitespace-nowrap"
              >
                <span className="grid h-9 w-9 sm:h-10 sm:w-10 flex-none place-items-center rounded-[13px] bg-[var(--cb-pill)] text-[var(--cb-on-pill)]">
                  <Tractor className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                </span>
                <span className="grid leading-[1.2]">
                  <b className="text-[14px] sm:text-[16px] font-bold tracking-[-0.02em] whitespace-nowrap">
                    KrishiFleet <span className="opacity-70">OS</span>
                  </b>
                  <small className="cb-muted hidden sm:block whitespace-nowrap text-[11px]">
                    {t('brand.tagline')}
                  </small>
                </span>
              </Link>

              <div className="hidden min-w-0 flex-1 justify-center 2xl:flex overflow-hidden">
                <PillNavTabs
                  label="Primary"
                  items={tabsWithCounts}
                  activeHref={activeHref}
                  onSelect={(href) => router.push(href)}
                />
              </div>

              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                <LanguageSwitcher variant="light" />
                <span
                  className="inline-flex items-center gap-1 rounded-full bg-amber-300/90 px-2 sm:px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-950 shadow-xs whitespace-nowrap"
                  title="Interactive preview using clearly labelled sample data. No live database is modified."
                >
                  <ShieldAlert className="h-3 w-3 shrink-0" />
                  <span className="hidden sm:inline">{t('nav.demoBadge')}</span>
                  <span className="sm:hidden">DEMO</span>
                </span>
                <span className="hidden sm:inline-flex shrink-0">
                  <Link
                    href="/login"
                    className="cb-btn h-9 px-3 text-xs"
                  >
                    <LogIn size={14} />
                    {t('nav.signIn')}
                  </Link>
                </span>
                <Link
                  href="/demo/settings"
                  className="hidden sm:grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--cb-glass-2)] text-xs font-bold shadow-[inset_0_0_0_1px_var(--cb-rim)]"
                  title="Demo Admin Settings"
                >
                  DA
                </Link>
              </div>
            </div>

            {/* Dedicated pill bar row on lg/xl (1024–1535px) so zero clipping ever happens */}
            <div className="hidden w-full justify-center lg:flex 2xl:hidden">
              <PillNavTabs
                label="Primary tablet"
                items={tabsWithCounts}
                activeHref={activeHref}
                onSelect={(href) => router.push(href)}
              />
            </div>
          </motion.header>

          {/* Main Area */}
          <main className="min-w-0 flex-1 px-4 pb-28 sm:px-6 lg:pb-10 lg:pl-[96px] lg:pr-7">
            {/* Page Heading + Live Fleet Odometer */}
            <div className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-2.5">
              <RiseTitle key={pathname} text={pageTitle} />
              <div
                className="ml-auto inline-flex h-[34px] items-center gap-2 rounded-full bg-[var(--cb-mint)] pl-3 pr-3.5 text-[13px] font-semibold text-[#14202a]"
                title="Live booked units and active dispatches in sample data"
              >
                <span className="cb-ping relative h-[7px] w-[7px] rounded-full bg-current" aria-hidden="true" />
                <Odometer value={liveFleet} />
                <span className="font-medium max-sm:hidden">active now</span>
              </div>
            </div>

            {children}
          </main>
        </div>

        {/* Mobile More Sheet */}
        <AnimatePresence>
          {moreOpen && (
            <div className="fixed inset-0 z-50 lg:hidden">
              <motion.div
                className="absolute inset-0 bg-black/35 backdrop-blur-xs"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMoreOpen(false)}
              />
              <motion.div
                className="cb-float absolute inset-x-3 bottom-20 rounded-[24px] p-5 text-[var(--cb-text)]"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                transition={{ duration: 0.3, ease: EXPO }}
              >
                <div className="flex items-center justify-between mb-3">
                  <b className="text-sm font-bold">All Modules</b>
                  <button
                    type="button"
                    onClick={() => setMoreOpen(false)}
                    className="rounded-full p-1.5 hover:bg-[var(--cb-well)]"
                    aria-label="Close"
                  >
                    <X size={16} />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    ...PRIMARY_TAB_KEYS.map((it) => ({ href: it.href, label: t(it.key) })),
                    { href: '/demo/settings', label: t('nav.settings') },
                  ].map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMoreOpen(false)}
                      className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold transition ${
                        pathname === item.href
                          ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)]'
                          : 'bg-[var(--cb-well)] hover:opacity-80'
                      }`}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
                <div className="mt-4 flex gap-2 border-t border-[var(--cb-line)] pt-3">
                  <button
                    type="button"
                    onClick={cyclePalette}
                    className="cb-btn h-9 flex-1 text-xs capitalize"
                  >
                    Palette: {palette}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen(false)
                      setWorkflowOpen(true)
                    }}
                    className="cb-btn h-9 flex-1 text-xs"
                  >
                    How It Works
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetDemoData()
                      setMoreOpen(false)
                    }}
                    className="cb-btn h-9 flex-1 text-xs"
                  >
                    Reset
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* How It Works Modal */}
        <DemoModal
          open={workflowOpen}
          title="How KrishiFleet OS Works"
          subtitle="End-to-end agricultural equipment rental workflow"
          onClose={() => setWorkflowOpen(false)}
        >
          <div className="space-y-3">
            {WORKFLOW_STEPS.map((s) => (
              <div key={s.step} className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3 text-slate-900">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-xs font-bold text-white">
                  {s.step}
                </div>
                <div>
                  <p className="text-xs font-semibold">{s.title}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{s.desc}</p>
                </div>
              </div>
            ))}
            <div className="pt-2 text-right">
              <Link href="/" className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline">
                Back to Public Website <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </DemoModal>

        <ToastBanner message={toast} onClose={clearToast} />
      </div>
    </MotionConfig>
  )
}
