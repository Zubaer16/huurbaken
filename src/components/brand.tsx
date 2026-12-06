import Link from 'next/link'
import type { Locale } from '@/lib/content'

export function Brand({ locale, home }: { locale: Locale; home: string }) {
  return (
    <Link
      className="brand"
      href={`/${locale}`}
      prefetch={false}
      aria-label={`Huurbaken, ${home}`}
    >
      <svg
        width="39"
        height="39"
        viewBox="0 0 42 42"
        fill="none"
        aria-hidden="true"
      >
        <rect width="42" height="42" rx="9" fill="currentColor" />
        <path
          d="M10 31V16l11-6 11 6v15M16 31V19m10 12V19M16 24h10"
          stroke="#fffaf4"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      Huurbaken
    </Link>
  )
}
