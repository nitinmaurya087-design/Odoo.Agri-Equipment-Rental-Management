'use client'

import Link from 'next/link'
import { Mail, ArrowLeft } from 'lucide-react'
import { LiquidAuthShell } from '@/components/auth/LiquidAuthShell'

export default function ForgotPasswordPage() {
  return (
    <LiquidAuthShell
      title="Password recovery"
      subtitle="Better Auth recovery via configured email provider"
    >
      <div className="space-y-4 text-xs text-slate-300">
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-amber-200">
          <Mail className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
          <p>
            Password reset emails require an outbound SMTP / email provider configured with{' '}
            <code className="font-mono text-[11px]">BETTER_AUTH_URL</code>. Contact your
            administrator to reset credentials until email delivery is connected.
          </p>
        </div>
        <Link
          href="/login"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 py-2.5 text-sm font-medium text-white hover:bg-white/15 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Login
        </Link>
      </div>
    </LiquidAuthShell>
  )
}
