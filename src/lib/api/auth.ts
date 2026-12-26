import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'

export async function requireAuth() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    })

    if (!session?.user) {
      return {
        user: null,
        session: null,
        errorResponse: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
      }
    }

    return {
      user: session.user,
      session: session.session,
      errorResponse: null,
    }
  } catch {
    return {
      user: null,
      session: null,
      errorResponse: NextResponse.json({ error: 'Authentication service unavailable' }, { status: 503 }),
    }
  }
}

export async function requireRole(allowedRoles: string[]) {
  const result = await requireAuth()
  if (result.errorResponse || !result.user) return result

  const userRole = ((result.user as { role?: string }).role || 'staff').toLowerCase()
  if (!allowedRoles.map((r) => r.toLowerCase()).includes(userRole)) {
    return {
      user: null,
      session: null,
      errorResponse: NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
    }
  }

  return result
}
