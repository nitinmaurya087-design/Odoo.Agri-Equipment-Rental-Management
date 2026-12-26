'use client'

import { useState, useEffect, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import {
  LayoutDashboard,
  Users,
  MapPin,
  CalendarCheck,
  CalendarClock,
  Tractor,
  HardHat,
  Briefcase,
  Wrench,
  AlertTriangle,
  Fuel,
  FileText,
  IndianRupee,
  Wallet,
  Landmark,
  BarChart3,
  Bell,
  Compass,
  Settings,
  Sun,
  Moon,
  Palette,
  LogOut,
  LayoutGrid,
  MoreHorizontal,
  X,
  ClipboardCheck,
  FileSignature,
  Package,
  Target,
  Plug,
} from 'lucide-react'
import { useSession, signOut } from '@/lib/auth-client'
import { useLanguage } from '@/components/i18n/LanguageProvider'
import { LanguageSwitcher } from '@/components/i18n/LanguageSwitcher'
import type { TranslationKey } from '@/lib/i18n'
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

const ALL_MODULES: { key: TranslationKey; href: string; icon: typeof LayoutDashboard }[] = [
  { key: 'nav.dashboard', href: '/dashboard', icon: LayoutDashboard },
  { key: 'nav.crm', href: '/crm', icon: Target },
  { key: 'nav.contracts', href: '/contracts', icon: FileSignature },
  { key: 'nav.map', href: '/dashboard/map', icon: Compass },
  { key: 'nav.farmers', href: '/farmers', icon: Users },
  { key: 'nav.villages', href: '/villages', icon: MapPin },
  { key: 'nav.bookings', href: '/bookings', icon: CalendarCheck },
  { key: 'nav.scheduling', href: '/scheduling', icon: CalendarClock },
  { key: 'nav.equipment', href: '/equipment', icon: Tractor },
  { key: 'nav.operators', href: '/operators', icon: HardHat },
  { key: 'nav.jobs', href: '/jobs', icon: Briefcase },
  { key: 'nav.inspections', href: '/inspections', icon: ClipboardCheck },
  { key: 'nav.tools', href: '/tools', icon: Wrench },
  { key: 'nav.maintenance', href: '/maintenance', icon: AlertTriangle },
  { key: 'nav.inventory', href: '/inventory', icon: Package },
  { key: 'nav.fuel', href: '/fuel', icon: Fuel },
  { key: 'nav.invoices', href: '/invoices', icon: FileText },
  { key: 'nav.payments', href: '/payments', icon: IndianRupee },
  { key: 'nav.payouts', href: '/payouts', icon: Wallet },
  { key: 'nav.subsidy', href: '/subsidy', icon: Landmark },
  { key: 'nav.reports', href: '/reports', icon: BarChart3 },
  { key: 'nav.notifications', href: '/notifications', icon: Bell },
  { key: 'nav.integrations', href: '/integrations', icon: Plug },
  { key: 'nav.settings', href: '/settings', icon: Settings },
]

const PRIMARY_TABS: { href: string; key: TranslationKey }[] = [
  { href: '/dashboard', key: 'nav.overview' },
  { href: '/bookings', key: 'nav.bookings' },
  { href: '/equipment', key: 'nav.equipment' },
  { href: '/farmers', key: 'nav.farmers' },
  { href: '/operators', key: 'nav.operators' },
  { href: '/invoices', key: 'nav.billing' },
  { href: '/maintenance', key: 'nav.maintenance' },
  { href: '/dashboard/map', key: 'nav.map' },
  { href: '/reports', key: 'nav.reports' },
]

const PALETTES: CorbelPalette[] = ['sage', 'mono', 'pastel', 'ocean']

interface NotificationItem {
  id: string
  title: string
  message: string
  is_read: boolean
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { t } = useLanguage()
  const { data: sessionData } = useSession()
  const userEmail = sessionData?.user?.email || 'Not signed in'
  const userName = sessionData?.user?.name || 'Administrator'
  const initials = userName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'AD'

  const [theme, setTheme] = useState<CorbelTheme>('light')
  const [palette, setPalette] = useState<CorbelPalette>('sage')
  const [bellOpen, setBellOpen] = useState(false)
  const [modulesOpen, setModulesOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [activeBookingsCount, setActiveBookingsCount] = useState(0)
  const [liveFleet, setLiveFleet] = useState(0)

  const isDashboardHome = pathname === '/dashboard'

  useEffect(() => {
    let active = true
    const timer = setTimeout(() => {
      fetch('/api/notifications', { credentials: 'same-origin', cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (!active || !json?.notifications) return
          setNotifications(json.notifications.slice(0, 5))
          setUnreadCount(json.notifications.filter((n: NotificationItem) => !n.is_read).length)
        })
        .catch(() => {})

      fetch('/api/dashboard/stats', { credentials: 'same-origin', cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((stats) => {
          if (!active || !stats) return
          const activeBk = Number(stats.activeBookings || 0) + Number(stats.pendingBookings || 0)
          setActiveBookingsCount(activeBk)
          setLiveFleet(Number(stats.rentedEquipment || 0) + Number(stats.activeBookings || 0))
        })
        .catch(() => {})
    }, 0)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [pathname])

  async function handleLogout() {
    await signOut()
    router.push('/login')
    router.refresh()
  }

  function cyclePalette() {
    setPalette((curr) => {
      const idx = PALETTES.indexOf(curr)
      return PALETTES[(idx + 1) % PALETTES.length]
    })
  }

  const tabsWithCounts: PillNavItem[] = PRIMARY_TABS.map((item) => ({
    href: item.href,
    label: t(item.key),
    ...(item.href === '/bookings' && activeBookingsCount > 0 ? { count: activeBookingsCount } : {}),
  }))

  const activeHref =
    PRIMARY_TABS.find((tab) =>
      tab.href === '/dashboard' ? pathname === '/dashboard' : pathname === tab.href || pathname.startsWith(`${tab.href}/`)
    )?.href || ''

  const currentModule = ALL_MODULES.find(
    (m) => pathname === m.href || (m.href !== '/dashboard' && pathname.startsWith(`${m.href}/`))
  )
  const pageTitle = currentModule ? t(currentModule.key) : t('nav.dashboard')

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
              aria-label="Tools and navigation"
              className="relative flex items-center gap-1 rounded-full bg-[var(--cb-dock)] p-1.5 text-[var(--cb-on-dock)] shadow-[0_20px_40px_-18px_rgba(10,20,30,.5)] lg:flex-col lg:p-2"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, ease: EXPO, delay: 0.05 }}
            >
              <span className="lg:hidden">
                <Link
                  href="/dashboard"
                  aria-label="Dashboard"
                  aria-current={pathname === '/dashboard' ? 'page' : undefined}
                  className="cb-dock-btn"
                >
                  <LayoutDashboard size={18} />
                </Link>
              </span>
              <span className="lg:hidden">
                <Link
                  href="/bookings"
                  aria-label="Bookings"
                  aria-current={pathname.startsWith('/bookings') ? 'page' : undefined}
                  className="cb-dock-btn"
                >
                  <CalendarCheck size={18} />
                  {activeBookingsCount > 0 && (
                    <span className="absolute right-0.5 top-0.5 h-[16px] min-w-[16px] rounded-full bg-[var(--cb-coral)] px-1 text-center text-[10px] font-bold leading-[16px] text-[#14202a]">
                      {activeBookingsCount}
                    </span>
                  )}
                </Link>
              </span>

              <span className="max-lg:hidden">
                <button
                  type="button"
                  onClick={() => {
                    setBellOpen(false)
                    setModulesOpen((v) => !v)
                  }}
                  aria-label="All 17 modules"
                  aria-expanded={modulesOpen}
                  className="cb-dock-btn"
                >
                  <LayoutGrid size={18} />
                  <span className="cb-tipr">All Modules</span>
                </button>
              </span>

              <Link
                href="/dashboard/map"
                aria-label="Fleet GPS Map"
                aria-current={pathname.startsWith('/dashboard/map') ? 'page' : undefined}
                className="cb-dock-btn"
              >
                <Compass size={18} />
                <span className="cb-tipr max-lg:hidden">GPS Map</span>
              </Link>

              <span className="max-lg:hidden">
                <Link
                  href="/settings"
                  aria-label="Settings"
                  aria-current={pathname.startsWith('/settings') ? 'page' : undefined}
                  className="cb-dock-btn"
                >
                  <Settings size={18} />
                  <span className="cb-tipr">Settings</span>
                </Link>
              </span>

              <span className="lg:hidden">
                <button
                  type="button"
                  onClick={() => {
                    setBellOpen(false)
                    setModulesOpen((v) => !v)
                  }}
                  aria-label="More modules"
                  aria-expanded={modulesOpen}
                  className="cb-dock-btn"
                >
                  <MoreHorizontal size={18} />
                </button>
              </span>

              <span className="mx-1 my-2 w-px bg-white/15 lg:mx-2.5 lg:my-1 lg:h-px lg:w-auto" aria-hidden="true" />

              <button
                type="button"
                onClick={() => {
                  setModulesOpen(false)
                  setBellOpen((v) => !v)
                }}
                aria-label="Notifications"
                aria-expanded={bellOpen}
                className="cb-dock-btn"
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="absolute right-[10px] top-[9px] h-2 w-2 rounded-full bg-[var(--cb-down)] shadow-[0_0_0_2px_var(--cb-dock)]" />
                )}
                <span className="cb-tipr max-lg:hidden">Notifications{unreadCount > 0 ? ` (${unreadCount})` : ''}</span>
              </button>

              <span className="max-lg:hidden">
                <button
                  type="button"
                  onClick={cyclePalette}
                  aria-label={`Change palette (${palette})`}
                  className="cb-dock-btn"
                >
                  <Palette size={18} />
                  <span className="cb-tipr capitalize">Palette: {palette}</span>
                </button>
              </span>

              <button
                type="button"
                onClick={() => setTheme((curr) => (curr === 'light' ? 'dark' : 'light'))}
                aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                className="cb-dock-btn"
              >
                {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
                <span className="cb-tipr max-lg:hidden">{theme === 'dark' ? 'Light theme' : 'Dark theme'}</span>
              </button>

              <span className="max-lg:hidden">
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label={t('nav.signOut')}
                  className="cb-dock-btn"
                >
                  <LogOut size={18} />
                  <span className="cb-tipr">{t('nav.signOut')}</span>
                </button>
              </span>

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
                        <b className="text-sm font-bold">{t('nav.notifications')}</b>
                        <Link
                          href="/notifications"
                          onClick={() => setBellOpen(false)}
                          className="text-xs font-semibold hover:underline"
                        >
                          View all
                        </Link>
                      </div>
                      {notifications.length === 0 ? (
                        <p className="px-4 py-5 text-center text-xs cb-faint">No notifications yet.</p>
                      ) : (
                        <ul className="divide-y divide-[var(--cb-line)]">
                          {notifications.map((n) => (
                            <li key={n.id} className="px-4 py-3">
                              <p className="text-xs font-semibold">{n.title}</p>
                              <p className="mt-0.5 text-[11px] cb-faint">{n.message}</p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
            </motion.nav>
          </div>

          {/* Top Header Bar */}
          <motion.header
            className="flex flex-col gap-3 px-4 pb-3 pt-4 sm:px-6 lg:pb-4 lg:pl-[96px] lg:pr-7 lg:pt-5"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EXPO }}
          >
            <div className="flex w-full items-center justify-between gap-2 sm:gap-4">
              <Link
                href="/dashboard"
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
                <LanguageSwitcher variant={theme === 'dark' ? 'dark' : 'light'} />
                <span className="hidden sm:inline-flex shrink-0">
                  <button
                    type="button"
                    onClick={() => setModulesOpen(true)}
                    className="cb-btn h-9 px-3 text-xs"
                  >
                    <LayoutGrid size={14} />
                    Modules (17)
                  </button>
                </span>
                <span className="hidden sm:inline-flex shrink-0">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="cb-btn h-9 px-3 text-xs"
                    title={`Sign out (${userEmail})`}
                  >
                    <LogOut size={14} />
                    {t('nav.signOut')}
                  </button>
                </span>
                <Link
                  href="/settings"
                  className="hidden sm:grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--cb-glass-2)] text-xs font-bold shadow-[inset_0_0_0_1px_var(--cb-rim)]"
                  title={`${userName} · ${userEmail}`}
                >
                  {initials}
                </Link>
              </div>
            </div>

            {/* Dedicated pill bar row on lg/xl (1024–1535px) so zero clipping happens */}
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
            <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-2.5 pb-1.5">
              <RiseTitle key={pathname} text={pageTitle} />
              <div
                className="ml-auto inline-flex min-h-[36px] shrink-0 items-center gap-2 rounded-full bg-[var(--cb-mint)] pl-3 pr-3.5 text-[13px] font-semibold leading-none text-[#14202a]"
                title="Live active bookings and rented machines from PostgreSQL"
              >
                <span className="cb-ping relative h-[7px] w-[7px] shrink-0 rounded-full bg-current" aria-hidden="true" />
                <Odometer value={liveFleet} />
                <span className="font-medium max-sm:hidden">active now</span>
              </div>
            </div>

            {isDashboardHome ? (
              children
            ) : (
              <div className="rounded-[26px] border border-black/10 bg-[#0b1220] p-4 text-slate-100 shadow-[0_24px_60px_-24px_rgba(10,20,30,0.45)] sm:p-6">
                {children}
              </div>
            )}
          </main>
        </div>

        {/* All 17 Modules Drawer / Modal (desktop + mobile) */}
        <AnimatePresence>
          {modulesOpen && (
            <div className="fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center sm:p-6">
              <motion.div
                className="absolute inset-0 bg-black/40 backdrop-blur-xs"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setModulesOpen(false)}
              />
              <motion.div
                role="dialog"
                aria-label="All KrishiFleet OS Modules"
                className="cb-float relative z-10 max-h-[82vh] w-full max-w-2xl overflow-y-auto rounded-[26px] p-5 text-[var(--cb-text)] sm:p-6"
                initial={{ opacity: 0, y: 20, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 16, scale: 0.97 }}
                transition={{ duration: 0.25, ease: EXPO }}
              >
                <div className="mb-4 flex items-center justify-between border-b border-[var(--cb-line)] pb-3">
                  <div>
                    <h2 className="text-base font-bold">All 17 Modules & Tools</h2>
                    <p className="text-xs cb-muted">{userName} · {userEmail}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModulesOpen(false)}
                    className="rounded-full p-1.5 hover:bg-[var(--cb-well)]"
                    aria-label="Close"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {ALL_MODULES.map((item) => {
                    const Icon = item.icon
                    const active = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(`${item.href}/`))
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setModulesOpen(false)}
                        className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                          active
                            ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)]'
                            : 'bg-[var(--cb-well)] hover:opacity-85'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{t(item.key)}</span>
                      </Link>
                    )
                  })}
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--cb-line)] pt-3">
                  <button type="button" onClick={cyclePalette} className="cb-btn h-9 px-3 text-xs capitalize">
                    <Palette size={14} /> Palette: {palette}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme((curr) => (curr === 'light' ? 'dark' : 'light'))}
                    className="cb-btn h-9 px-3 text-xs"
                  >
                    {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
                    {theme === 'dark' ? 'Light theme' : 'Dark theme'}
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="cb-btn ml-auto h-9 px-3 text-xs"
                  >
                    <LogOut size={14} />
                    {t('nav.signOut')}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  )
}
