'use client'

import { useEffect, useState } from 'react'
import { CheckCheck } from 'lucide-react'
import { NotificationItem, NotificationTemplate } from '@/types/database'
import { formatIndianDateTime } from '@/lib/utils'
import { PageHeader, StatusBadge, EmptyState } from '@/components/ui/DataUI'

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>([])
  const [templates, setTemplates] = useState<NotificationTemplate[]>([])

  async function loadData() {
    const res = await fetch('/api/notifications')
    if (res.ok) { const j = await res.json(); setItems(j.notifications || []); setTemplates(j.templates || []) }
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function markAllRead() {
    await fetch('/api/notifications', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ markAllRead: true }) })
    void loadData()
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Notifications & Alerts" description="In-app alerts and Hindi/English message templates" actions={<button onClick={markAllRead} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs text-white"><CheckCheck className="h-4 w-4 text-emerald-400" />Mark All Read</button>} />
      {items.length === 0 ? <EmptyState title="No notifications yet" description="System alerts appear here as bookings and payments occur." /> : (
        <div className="space-y-2">{items.map((n) => <div key={n.id} className="glass-card rounded-2xl p-4 flex justify-between"><div><p className="text-sm font-semibold text-white">{n.title}</p><p className="text-xs text-slate-400">{n.message}</p><p className="text-[10px] text-slate-500 mt-1">{formatIndianDateTime(n.created_at)}</p></div><StatusBadge status={n.type} /></div>)}</div>
      )}
      {templates.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">{templates.map((t) => <div key={t.id} className="glass-card rounded-2xl p-4"><p className="text-xs font-semibold text-white">{t.title}</p><p className="mt-2 text-xs text-slate-300">{t.body_template}</p></div>)}</div>
      )}
    </div>
  )
}
