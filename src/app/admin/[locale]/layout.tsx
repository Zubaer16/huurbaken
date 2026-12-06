import localFont from 'next/font/local'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { notFound } from 'next/navigation'
import { isLocale } from '@/lib/content'
import { adminCopy } from '@/lib/admin'
import '../../globals.css'
import '../admin.css'

const manrope = localFont({
  src: '../../../../node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2',
  variable: '--font-manrope',
  weight: '200 800',
  display: 'swap',
})
const playfair = localFont({
  src: '../../../../node_modules/@fontsource-variable/playfair-display/files/playfair-display-latin-wght-normal.woff2',
  variable: '--font-playfair',
  weight: '400 900',
  display: 'swap',
  adjustFontFallback: 'Times New Roman',
})

type Props = { children: ReactNode; params: Promise<{ locale: string }> }
export async function generateMetadata({
  params,
}: Pick<Props, 'params'>): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  return {
    title: `${adminCopy[locale].title} | Huurbaken`,
    robots: { index: false, follow: false },
    icons: { icon: '/favicon.svg' },
  }
}
export default async function AdminLayout({ children, params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const copy = adminCopy[locale]
  return (
    <html lang={locale} className={`${manrope.variable} ${playfair.variable}`}>
      <body>
        <a href="#admin-main" className="skip">
          {copy.skip}
        </a>
        {children}
        <footer className="wrap admin-footer">{copy.footer}</footer>
      </body>
    </html>
  )
}
