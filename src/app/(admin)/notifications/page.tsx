'use client'

import { useEffect, useState } from 'react'
import { Bell, CheckCheck, AlertTriangle, Wrench, IndianRupee, Copy, Check } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { NotificationItem, NotificationTemplate } from '@/types/database'
import { formatIndianDateTime } from '@/lib/utils'
import { PageHeader, StatCard, StatusBadge, EmptyState } from '@/components/ui/DataUI'

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [templates, setTemplates] = useState<NotificationTemplate[]>([])
  const [alerts, setAlerts] = useState({
    breakdowns: 0,
    unpaidInvoices: 0,
    overdueTools: 0,
  })
  const [filter, setFilter] = useState('all')
  const [tab, setTab] = useState<'feed' | 'templates'>('feed')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  async function loadData() {
    const supabase = createClient()
    const [nRes, tRes, bRes, invRes, trRes] = await Promise.all([
      supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('notification_templates').select('*').order('language', { ascending: false }),
      supabase.from('breakdown_reports').select('id', { count: 'exact', head: true }).neq('repair_status', 'resolved'),
      supabase.from('invoices').select('id', { count: 'exact', head: true }).in('status', ['unpaid', 'partial']),
      supabase.from('tool_rentals').select('id', { count: 'exact', head: true }).eq('status', 'rented'),
    ])
    setNotifications((nRes.data as NotificationItem[]) || [])
    setTemplates((tRes.data as NotificationTemplate[]) || [])
    setAlerts({
      breakdowns: bRes.count || 0,
      unpaidInvoices: invRes.count || 0,
      overdueTools: trRes.count || 0,
    })
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function markAllRead() {
    const supabase = createClient()
    await supabase.from('notifications').update({ is_read: true }).eq('is_read', false)
    loadData()
  }

  async function markRead(id: string) {
    const supabase = createClient()
    await supabase.from('notifications').update({ is_read: true }).eq('id', id)
    loadData()
  }

  function copyTemplate(tpl: NotificationTemplate) {
    navigator.clipboard.writeText(tpl.body_template)
    setCopiedId(tpl.id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const filtered =
    filter === 'all' ? notifications : notifications.filter((n) => n.type === filter || n.category === filter)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications & Alerts"
        description="Operational alerts, Hindi/English farmer message templates, and delivery status centre"
        actions={
          <button
            onClick={markAllRead}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
          >
            <CheckCheck className="h-4 w-4 text-emerald-400" />
            Mark All Read
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Active Breakdowns"
          value={alerts.breakdowns}
          icon={<AlertTriangle className="h-5 w-5" />}
          accent="rose"
        />
        <StatCard
          label="Unpaid / Partial Invoices"
          value={alerts.unpaidInvoices}
          icon={<IndianRupee className="h-5 w-5" />}
          accent="amber"
        />
        <StatCard
          label="Tools Currently Rented"
          value={alerts.overdueTools}
          icon={<Wrench className="h-5 w-5" />}
          accent="cyan"
        />
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-xs text-slate-300">
        <strong>Channel Status:</strong> In-App notifications are <strong>Active</strong>. External SMS /
        WhatsApp / Push gateways are <strong>Pending Provider Configuration</strong>.
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setTab('feed')}
          className={`rounded-xl px-4 py-2 text-xs font-medium ${
            tab === 'feed' ? 'bg-emerald-500 text-slate-950' : 'bg-white/5 text-slate-300'
          }`}
        >
          Notifications Feed ({notifications.length})
        </button>
        <button
          onClick={() => setTab('templates')}
          className={`rounded-xl px-4 py-2 text-xs font-medium ${
            tab === 'templates' ? 'bg-emerald-500 text-slate-950' : 'bg-white/5 text-slate-300'
          }`}
        >
          Hindi & English Templates ({templates.length})
        </button>
      </div>

      {tab === 'feed' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {['all', 'booking', 'breakdown', 'maintenance', 'payment', 'tool_overdue'].map((c) => (
              <button
                key={c}
                onClick={() => setFilter(c)}
                className={`rounded-xl px-3 py-1 text-xs capitalize ${
                  filter === c ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30' : 'bg-white/5 text-slate-400'
                }`}
              >
                {c.replace(/_/g, ' ')}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title="No notifications yet"
              description="System alerts for bookings, breakdowns, maintenance, and dues will appear here."
            />
          ) : (
            <div className="space-y-2.5">
              {filtered.map((n) => (
                <div
                  key={n.id}
                  className={`glass-card rounded-2xl p-4 flex items-start justify-between gap-4 ${
                    !n.is_read ? 'border-emerald-500/30' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="rounded-xl bg-emerald-500/15 p-2 text-emerald-400">
                      <Bell className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-white">{n.title}</p>
                        <StatusBadge status={n.type} />
                      </div>
                      <p className="mt-1 text-xs text-slate-300">{n.message}</p>
                      <p className="mt-1 text-[10px] text-slate-500">{formatIndianDateTime(n.created_at)}</p>
                    </div>
                  </div>
                  {!n.is_read && (
                    <button
                      onClick={() => markRead(n.id)}
                      className="rounded-lg bg-white/5 px-2.5 py-1 text-[11px] text-emerald-300 hover:bg-white/10 shrink-0"
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {templates.map((tpl) => (
            <div key={tpl.id} className="glass-card rounded-2xl p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-white">{tpl.title}</h3>
                  <p className="text-[11px] text-slate-400 uppercase">
                    {tpl.language === 'hi' ? 'Hindi' : 'English'} • {tpl.category}
                  </p>
                </div>
                <button
                  onClick={() => copyTemplate(tpl)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-white/10"
                >
                  {copiedId === tpl.id ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                  {copiedId === tpl.id ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="rounded-xl bg-white/5 p-3 text-xs text-slate-200 leading-relaxed">
                {tpl.body_template}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
