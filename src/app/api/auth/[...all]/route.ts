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
  } catch {
    return unavailable()
  }
}

export async function POST(request: Request) {
  if (!isAuthConfigured()) return unavailable()
  try {
    return await handler.POST(request)
  } catch {
    return unavailable()
  }
}
