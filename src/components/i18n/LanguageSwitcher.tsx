'use client'

import { Globe } from 'lucide-react'
import { useLanguage } from '@/components/i18n/LanguageProvider'

export function LanguageSwitcher({ variant = 'light' }: { variant?: 'light' | 'dark' }) {
  const { lang, setLang } = useLanguage()

  const isDark = variant === 'dark'

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={`inline-flex shrink-0 items-center gap-0.5 rounded-full border p-0.5 text-[11px] font-semibold whitespace-nowrap ${
        isDark
          ? 'border-white/15 bg-white/5 text-slate-200'
          : 'border-black/10 bg-white/80 text-stone-700 shadow-xs'
      }`}
    >
      <Globe className={`ml-1.5 h-3 w-3 shrink-0 ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`} />
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={`rounded-full px-2 py-1 transition ${
          lang === 'en'
            ? isDark
              ? 'bg-emerald-500 text-slate-950'
              : 'bg-stone-900 text-white'
            : isDark
              ? 'hover:bg-white/10 text-slate-300'
              : 'hover:bg-stone-100 text-stone-600'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('hi')}
        aria-pressed={lang === 'hi'}
        className={`rounded-full px-2 py-1 transition ${
          lang === 'hi'
            ? isDark
              ? 'bg-emerald-500 text-slate-950'
              : 'bg-stone-900 text-white'
            : isDark
              ? 'hover:bg-white/10 text-slate-300'
              : 'hover:bg-stone-100 text-stone-600'
        }`}
      >
        हिंदी
      </button>
    </div>
  )
}
