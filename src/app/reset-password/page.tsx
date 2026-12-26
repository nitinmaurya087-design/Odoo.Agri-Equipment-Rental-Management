'use client'

import { useState, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { AlertCircle, CheckCircle2, KeyRound, Loader2, ArrowLeft } from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { LiquidAuthShell } from '@/components/auth/LiquidAuthShell'

function ResetPasswordForm() {
  const searchParams = useSearchParams()
  const token = searchParams.get('token') || ''
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!token) {
      setError('Missing or invalid password reset token.')
      return
    }
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)
    try {
      const res = await authClient.resetPassword({
        newPassword,
        token,
      })
      if (res.error) {
        setError(res.error.message || 'Could not reset password. Your link may have expired.')
        return
      }
      setSuccess(true)
    } catch {
      setError('Authentication service is temporarily unavailable.')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="space-y-4 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
        <p className="text-sm font-semibold text-white">Password updated</p>
        <p className="text-xs text-slate-300">
          You can now sign in with your new password.
        </p>
        <Link
          href="/login"
          className="inline-flex w-full items-center justify-center rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 py-2.5 text-sm font-semibold text-slate-950"
        >
          Go to Sign In
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {!token && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>No reset token found in URL. Request a password reset link from your administrator.</span>
        </div>
      )}
      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      <div>
        <label htmlFor="rp-new" className="mb-1.5 block text-xs font-medium text-slate-300">
          New password
        </label>
        <input
          id="rp-new"
          type="password"
          required
          minLength={8}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="Minimum 8 characters"
          className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400/60 focus:outline-none"
        />
      </div>
      <div>
        <label htmlFor="rp-confirm" className="mb-1.5 block text-xs font-medium text-slate-300">
          Confirm new password
        </label>
        <input
          id="rp-confirm"
          type="password"
          required
          minLength={8}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Re-enter password"
          className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400/60 focus:outline-none"
        />
      </div>
      <button
        type="submit"
        disabled={loading || !token}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-60"
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
        {loading ? 'Updating...' : 'Reset Password'}
      </button>
      <Link
        href="/login"
        className="flex w-full items-center justify-center gap-1.5 pt-1 text-xs text-slate-400 hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Login
      </Link>
    </form>
  )
}

export default function ResetPasswordPage() {
  return (
    <LiquidAuthShell
      title="Reset password"
      subtitle="Set a new password for your KrishiFleet OS account"
    >
      <Suspense fallback={<div className="py-6 text-center text-xs text-slate-400">Loading...</div>}>
        <ResetPasswordForm />
      </Suspense>
    </LiquidAuthShell>
  )
}
