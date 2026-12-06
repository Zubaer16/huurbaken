import { Brand } from '@/components/brand'
import { adminCopy, adminHref } from '@/lib/admin'
import type { Locale } from '@/lib/content'

export function AdminHeader({
  locale,
  section,
  query,
}: {
  locale: Locale
  section: 'login' | 'enquiries'
  query?: Record<string, string | number>
}) {
  const copy = adminCopy[locale]
  return (
    <header className="site-header">
      <div className="wrap header-inner admin-header">
        <Brand locale={locale} home={copy.home} />
        <div className="admin-header-actions">
          <span className="admin-tag">{copy.title}</span>
          <nav className="languages" aria-label={copy.language}>
            {(['nl', 'en'] as const).map((language) => (
              <a
                key={language}
                href={adminHref(language, section, query)}
                hrefLang={language}
                lang={language}
                aria-label={
                  language === 'nl' ? 'NL – Nederlands' : 'EN – English'
                }
                aria-current={language === locale ? 'page' : undefined}
              >
                {language.toUpperCase()}
              </a>
            ))}
          </nav>
        </div>
      </div>
    </header>
  )
}
