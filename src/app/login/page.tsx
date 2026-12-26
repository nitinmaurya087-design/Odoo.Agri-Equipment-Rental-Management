'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, Loader2, LogIn, AlertCircle } from 'lucide-react'
import { signIn } from '@/lib/auth-client'
import { LiquidAuthShell } from '@/components/auth/LiquidAuthShell'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const res = await signIn.email({
        email: email.trim(),
        password,
      })

      if (res.error) {
        if (res.error.status === 503 || res.error.status >= 500) {
          setError(
            res.error.message ||
              'Authentication service is temporarily unavailable. Please try again shortly.'
          )
        } else {
          setError(res.error.message || 'Invalid email or password. Please try again.')
        }
        return
      }

      const params = new URLSearchParams(window.location.search)
      const next = params.get('next') || '/dashboard'
      const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard'
      router.push(safeNext)
      router.refresh()
    } catch {
      setError('Authentication service is temporarily unavailable. Please try again shortly.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <LiquidAuthShell
      title="Welcome back"
      subtitle="Sign in with Better Auth (Neon PostgreSQL)"
    >
      <form onSubmit={handleLogin} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">Email address</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@yourdomain.com"
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400/60 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-medium text-slate-300">Password</label>
            <Link
              href="/forgot-password"
              className="text-xs text-emerald-400 hover:text-emerald-300 transition-colors"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 pr-10 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400/60 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 hover:brightness-110 disabled:opacity-60 transition"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
          {loading ? 'Signing in...' : 'Sign In to Dashboard'}
        </button>

        <p className="pt-2 text-center text-xs text-slate-400">
          Need an account?{' '}
          <Link href="/signup" className="font-medium text-emerald-400 hover:text-emerald-300">
            Create account
          </Link>
        </p>

        <div className="border-t border-white/10 pt-4 text-center">
          <Link
            href="/demo"
            className="inline-flex w-full items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition"
          >
            Explore Interactive Demo (Sample Data)
          </Link>
        </div>
      </form>
    </LiquidAuthShell>
  )
}
