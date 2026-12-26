'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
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
  Search,
  LogOut,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react'
import { useSession, signOut } from '@/lib/auth-client'
import { useLanguage } from '@/components/i18n/LanguageProvider'
import { LanguageSwitcher } from '@/components/i18n/LanguageSwitcher'
import type { TranslationKey } from '@/lib/i18n'
import { cn } from '@/lib/utils'

const NAV_ITEMS: { key: TranslationKey; href: string; icon: typeof LayoutDashboard }[] = [
  { key: 'nav.dashboard', href: '/dashboard', icon: LayoutDashboard },
  { key: 'nav.map', href: '/dashboard/map', icon: Compass },
  { key: 'nav.farmers', href: '/farmers', icon: Users },
  { key: 'nav.villages', href: '/villages', icon: MapPin },
  { key: 'nav.bookings', href: '/bookings', icon: CalendarCheck },
  { key: 'nav.scheduling', href: '/scheduling', icon: CalendarClock },
  { key: 'nav.equipment', href: '/equipment', icon: Tractor },
  { key: 'nav.operators', href: '/operators', icon: HardHat },
  { key: 'nav.jobs', href: '/jobs', icon: Briefcase },
  { key: 'nav.tools', href: '/tools', icon: Wrench },
  { key: 'nav.maintenance', href: '/maintenance', icon: AlertTriangle },
  { key: 'nav.fuel', href: '/fuel', icon: Fuel },
  { key: 'nav.invoices', href: '/invoices', icon: FileText },
  { key: 'nav.payments', href: '/payments', icon: IndianRupee },
  { key: 'nav.payouts', href: '/payouts', icon: Wallet },
  { key: 'nav.subsidy', href: '/subsidy', icon: Landmark },
  { key: 'nav.reports', href: '/reports', icon: BarChart3 },
  { key: 'nav.notifications', href: '/notifications', icon: Bell },
]

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { t } = useLanguage()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { data: sessionData } = useSession()
  const userEmail = sessionData?.user?.email || 'Not signed in'
  const userName = sessionData?.user?.name || 'Administrator'
  const [searchQuery, setSearchQuery] = useState('')
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    const t = setTimeout(() => {
      fetch('/api/notifications')
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (json?.notifications) {
            setUnreadCount(json.notifications.filter((n: { is_read: boolean }) => !n.is_read).length)
          }
        })
        .catch(() => {})
    }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleLogout() {
    await signOut()
    router.push('/login')
    router.refresh()
  }

  function handleGlobalSearch(e: React.FormEvent) {
    e.preventDefault()
    if (!searchQuery.trim()) return
    router.push(`/bookings?q=${encodeURIComponent(searchQuery.trim())}`)
  }

  const currentNav = NAV_ITEMS.find((item) => pathname.startsWith(item.href))

  return (
    <div className="min-h-screen bg-[#06090f] text-slate-100 flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-72 border-r border-white/10 bg-[#080d18]/95 backdrop-blur-xl transition-transform duration-200 lg:static lg:translate-x-0 flex flex-col',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950 shadow-lg shadow-emerald-500/20">
              <Tractor className="h-5 w-5" />
            </div>
            <div>
              <span className="text-sm font-bold tracking-tight text-white">KrishiFleet</span>
              <span className="ml-1 text-xs font-semibold text-emerald-400">OS</span>
              <p className="text-[10px] text-slate-400">Agri Rental Suite</p>
            </div>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all',
                  active
                    ? 'bg-gradient-to-r from-emerald-500/20 to-cyan-500/10 text-emerald-300 border border-emerald-500/30 shadow-sm'
                    : 'text-slate-400 hover:bg-white/5 hover:text-slate-100 border border-transparent'
                )}
              >
                <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-emerald-400' : 'text-slate-400')} />
                <span className="truncate">{t(item.key)}</span>
              </Link>
            )
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="rounded-2xl bg-white/5 p-3 border border-white/10">
            <p className="text-xs font-semibold text-white truncate">{userName}</p>
            <p className="text-[11px] text-slate-400 truncate">{userEmail}</p>
            <button
              onClick={handleLogout}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20 transition"
            >
              <LogOut className="h-3.5 w-3.5" />
              {t('nav.signOut')}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-white/10 bg-[#06090f]/80 px-4 sm:px-6 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-white/10 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-400">
              <span>Admin</span>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="font-medium text-slate-200">{currentNav ? t(currentNav.key) : t('nav.overview')}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <LanguageSwitcher variant="dark" />
            <form onSubmit={handleGlobalSearch} className="relative hidden md:block">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search bookings, farmers..."
                className="w-64 rounded-xl border border-white/10 bg-white/5 py-1.5 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400/50 focus:outline-none"
              />
            </form>

            <Link
              href="/notifications"
              className="relative rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-white/10 transition"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-[10px] font-bold text-slate-950">
                  {unreadCount}
                </span>
              )}
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
