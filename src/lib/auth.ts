import { betterAuth } from 'better-auth'
import { getPool } from './db'

export function isAuthConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.BETTER_AUTH_SECRET)
}

const configuredAppUrl =
  process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
const isLocalApp =
  configuredAppUrl.includes('localhost') || configuredAppUrl.includes('127.0.0.1')

export const auth = betterAuth({
  database: getPool(),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
  },
  user: {
    additionalFields: {
      role: {
        type: 'string',
        defaultValue: 'staff',
        input: false,
      },
      phone: {
        type: 'string',
        required: false,
      },
    },
  },
  trustedOrigins: Array.from(
    new Set([
      configuredAppUrl,
      ...(process.env.NEXT_PUBLIC_APP_URL ? [process.env.NEXT_PUBLIC_APP_URL] : []),
      ...(isLocalApp ? ['http://localhost:3000', 'http://127.0.0.1:3000'] : []),
      'https://krishifleet-os.vercel.app',
    ])
  ),
  secret: process.env.BETTER_AUTH_SECRET || 'dev-placeholder-secret-change-in-production-32ch',
  baseURL: configuredAppUrl,
})
