import { NextResponse } from 'next/server'
import { auth, isAuthConfigured } from '@/lib/auth'
import { toNextJsHandler } from 'better-auth/next-js'

const handler = toNextJsHandler(auth)

function unavailable() {
  const msg = 'Authentication service is temporarily unavailable.'
  return NextResponse.json(
    { error: msg, message: msg, code: 'SERVICE_UNAVAILABLE' },
    { status: 503 }
  )
}

export async function GET(request: Request) {
  if (!isAuthConfigured()) return unavailable()
  try {
    return await handler.GET(request)
  } catch (err) {
    console.error('[auth GET] error:', err instanceof Error ? err.message : 'unknown error')
    return unavailable()
  }
}

export async function POST(request: Request) {
  if (!isAuthConfigured()) return unavailable()
  try {
    return await handler.POST(request)
  } catch (err) {
    console.error('[auth POST] error:', err instanceof Error ? err.message : 'unknown error')
    return unavailable()
  }
}
