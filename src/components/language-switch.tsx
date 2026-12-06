'use client'

import Link from 'next/link'
import type { Locale } from '@/lib/content'
import { useReviewMode } from './review-mode'

export function LanguageSwitch({ locale }: { locale: Locale }) {
  const review = useReviewMode()
  return (
    <nav
      className="languages"
      aria-label={locale === 'nl' ? 'Taal' : 'Language'}
    >
      {(['nl', 'en'] as const).map((language) => {
        const props = {
          hrefLang: language,
          lang: language,
          'aria-label': language === 'nl' ? 'NL – Nederlands' : 'EN – English',
          'aria-current': language === locale ? ('page' as const) : undefined,
        }
        // Full navigation in review mode preserves its explicit marker and the form anchor.
        return review ? (
          <a key={language} {...props} href={`/${language}?review=1#enquiry`}>
            {language.toUpperCase()}
          </a>
        ) : (
          <Link key={language} {...props} href={`/${language}`}>
            {language.toUpperCase()}
          </Link>
        )
      })}
    </nav>
  )
}
