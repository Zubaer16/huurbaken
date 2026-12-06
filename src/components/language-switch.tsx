import Link from 'next/link'
import type { Locale } from '@/lib/content'

export function LanguageSwitch({ locale }: { locale: Locale }) {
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
        return (
          <Link
            key={language}
            {...props}
            href={`/${language}`}
            prefetch={false}
          >
            {language.toUpperCase()}
          </Link>
        )
      })}
    </nav>
  )
}
