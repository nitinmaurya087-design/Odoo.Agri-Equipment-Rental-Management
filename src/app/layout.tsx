import type { Metadata } from 'next'
import { Geist, Geist_Mono, Noto_Sans_Devanagari } from 'next/font/google'
import { LanguageProvider } from '@/components/i18n/LanguageProvider'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

const notoDevanagari = Noto_Sans_Devanagari({
  variable: '--font-devanagari',
  subsets: ['devanagari'],
  weight: ['400', '500', '600', '700'],
})

export const metadata: Metadata = {
  title: 'KrishiFleet OS — Agricultural Equipment Rental & Fleet Management',
  description:
    'Enterprise-grade agricultural machinery rental management platform for Indian farms. Track tractors, harvesters, bookings, operators, fuel, GST-free billing, and dues in one platform.',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${notoDevanagari.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-[#05080f] text-slate-100 selection:bg-emerald-500/30 selection:text-emerald-200 font-[family-name:var(--font-geist-sans),var(--font-devanagari),sans-serif]">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  )
}
