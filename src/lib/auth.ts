import { betterAuth } from 'better-auth'
import { getPool } from './db'

export function isAuthConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.BETTER_AUTH_SECRET)
}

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
  trustedOrigins: [
    process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
    'https://krishifleet-os.vercel.app',
  ],
  secret: process.env.BETTER_AUTH_SECRET || 'dev-placeholder-secret-change-in-production-32ch',
  baseURL: process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
})
