import { betterAuth } from 'better-auth'
import { getPool } from './db'
import {
  buildPasswordResetEmail,
  buildVerificationEmail,
  sendTransactionalEmail,
} from './email'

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
    async sendResetPassword({ user, url }) {
      const msg = buildPasswordResetEmail({ name: user.name, resetUrl: url })
      await sendTransactionalEmail({
        to: user.email,
        subject: msg.subject,
        html: msg.html,
        text: msg.text,
      })
    },
  },
  emailVerification: {
    sendOnSignUp: false,
    async sendVerificationEmail({ user, url }) {
      const msg = buildVerificationEmail({ name: user.name, verifyUrl: url })
      await sendTransactionalEmail({
        to: user.email,
        subject: msg.subject,
        html: msg.html,
        text: msg.text,
      })
    },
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
