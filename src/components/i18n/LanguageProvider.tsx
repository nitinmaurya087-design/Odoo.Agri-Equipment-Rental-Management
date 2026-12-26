'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  formatLocaleCurrency,
  formatLocaleDate,
  translate,
  type Language,
  type TranslationKey,
} from '@/lib/i18n'

interface LanguageContextValue {
  lang: Language
  setLang: (next: Language) => void
  t: (key: TranslationKey) => string
  formatCurrency: (amount: number) => string
  formatDate: (dateStr: string) => string
}

const STORAGE_KEY = 'krishifleet_lang'

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  setLang: () => {},
  t: (key) => translate('en', key),
  formatCurrency: (amt) => formatLocaleCurrency(amt, 'en'),
  formatDate: (d) => formatLocaleDate(d, 'en'),
})

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>('en')

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (saved === 'hi' || saved === 'en') {
        const t = setTimeout(() => {
          setLangState(saved)
        }, 0)
        document.documentElement.lang = saved
        return () => clearTimeout(t)
      }
    } catch {
      // Ignore storage access errors in restricted browsers
    }
  }, [])

  const setLang = useCallback((next: Language) => {
    setLangState(next)
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next
      document.cookie = `${STORAGE_KEY}=${next}; path=/; max-age=31536000; SameSite=Lax`
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Ignore storage quota errors
    }
  }, [])

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLang,
      t: (key) => translate(lang, key),
      formatCurrency: (amt) => formatLocaleCurrency(amt, lang),
      formatDate: (d) => formatLocaleDate(d, lang),
    }),
    [lang, setLang]
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  return useContext(LanguageContext)
}
