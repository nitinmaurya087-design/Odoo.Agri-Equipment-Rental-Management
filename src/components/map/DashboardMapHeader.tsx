'use client'

import { useLanguage } from '@/components/i18n/LanguageProvider'

export function DashboardMapHeader() {
  const { t, lang } = useLanguage()

  return (
    <div>
      <h1 className="text-xl font-bold tracking-tight text-white">{t('map.title')}</h1>
      <p className="mt-1 text-xs text-slate-400">
        {lang === 'hi'
          ? 'डेटाबेस में सहेजे गए वास्तविक निर्देशांक और स्पष्ट ऑपरेटर सहमति के साथ ब्राउज़र डिवाइस GPS।'
          : 'Real stored database coordinates and browser device GPS with explicit operator tracking consent.'}
      </p>
    </div>
  )
}
