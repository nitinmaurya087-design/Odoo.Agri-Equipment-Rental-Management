'use client'

import { useEffect, useState } from 'react'
import { RefreshCw, Send, Plug, CheckCircle2, AlertCircle, XCircle } from 'lucide-react'
import { PageHeader } from '@/components/ui/DataUI'

interface ProviderItem {
  id: string
  name: string
  category: string
  status: string
  requiredEnv: string[]
  missingEnv: string[]
  details: string
}

const STATUS_STYLE: Record<string, string> = {
  CONNECTED: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-200',
  LIVE: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-200',
  'TEST MODE': 'border-sky-500/35 bg-sky-500/15 text-sky-200',
  'NOT CONFIGURED': 'border-amber-500/35 bg-amber-500/10 text-amber-200',
  'CONFIGURATION REQUIRED': 'border-amber-500/35 bg-amber-500/10 text-amber-200',
  'CONNECTION FAILED': 'border-rose-500/35 bg-rose-500/15 text-rose-200',
}

export default function IntegrationsPage() {
  const [providers, setProviders] = useState<ProviderItem[]>([])
  const [checkedAt, setCheckedAt] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [testEmail, setTestEmail] = useState('')
  const [testStatus, setTestStatus] = useState<{ ok: boolean; msg: string } | null>(null)
  const [sending, setSending] = useState(false)

  async function loadStatus() {
    setLoading(true)
    const res = await fetch('/api/integrations/status', { credentials: 'same-origin', cache: 'no-store' })
    if (res.ok) {
      const json = await res.json()
      setProviders(json.providers || [])
      setCheckedAt(json.checkedAt || null)
    }
    setLoading(false)
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadStatus() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleTestEmail(e: React.FormEvent) {
    e.preventDefault()
    setTestStatus(null)
    setSending(true)
    try {
      const res = await fetch('/api/integrations/test-email', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: testEmail.trim() }),
      })
      const json = await res.json().catch(() => ({}))
      if (res.ok && json.sent) {
        setTestStatus({ ok: true, msg: `Test email sent (${json.messageId || 'accepted by SMTP'}).` })
      } else {
        setTestStatus({ ok: false, msg: json.error || 'Could not send test email.' })
      }
    } catch {
      setTestStatus({ ok: false, msg: 'Network error while testing SMTP.' })
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Integration Center"
        description="Honest live health & env-var status for Neon, Better Auth, Cloudflare R2, SMTP, Razorpay, Odoo ERP, WhatsApp, and GPS — secret values are never exposed."
        actions={
          <button
            type="button"
            onClick={() => void loadStatus()}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Health
          </button>
        }
      />

      {checkedAt && (
        <p className="text-[11px] text-slate-400">
          Last checked: {new Date(checkedAt).toLocaleString('en-IN')}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {providers.map((p) => {
          const style = STATUS_STYLE[p.status] || 'border-white/15 bg-white/5 text-slate-200'
          const Icon =
            p.status === 'CONNECTED' || p.status === 'LIVE'
              ? CheckCircle2
              : p.status === 'CONNECTION FAILED'
                ? XCircle
                : AlertCircle
          return (
            <div key={p.id} className="glass-card rounded-2xl border border-white/10 p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-400">{p.category}</p>
                  <h2 className="mt-0.5 flex items-center gap-2 text-sm font-semibold text-white">
                    <Plug className="h-4 w-4 text-emerald-400" />
                    {p.name}
                  </h2>
                </div>
                <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${style}`}>
                  <Icon className="h-3 w-3" />
                  {p.status}
                </span>
              </div>
              <p className="text-xs text-slate-300">{p.details}</p>
              {p.missingEnv.length > 0 && (
                <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] text-slate-400">
                  <span className="font-semibold text-slate-200">Missing env vars:</span>{' '}
                  <code className="font-mono text-amber-200">{p.missingEnv.join(', ')}</code>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* SMTP Send Test Email Panel */}
      <section className="glass-card rounded-2xl border border-white/10 p-5 space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-white">SMTP / Nodemailer Test Email</h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Sends a single test message only when SMTP credentials are configured on the server.
          </p>
        </div>
        <form onSubmit={handleTestEmail} className="flex flex-col gap-2 sm:flex-row">
          <input
            type="email"
            required
            placeholder="your-test-inbox@example.com"
            value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
            className="flex-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
          />
          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5" />
            {sending ? 'Sending...' : 'Send Test Email'}
          </button>
        </form>
        {testStatus && (
          <div
            className={`rounded-xl border p-3 text-xs ${
              testStatus.ok
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-200'
            }`}
          >
            {testStatus.msg}
          </div>
        )}
      </section>
    </div>
  )
}
