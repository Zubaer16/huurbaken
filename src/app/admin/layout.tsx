import localFont from 'next/font/local'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { Brand } from '@/components/brand'
import '../globals.css'
import './reviewer.css'

const manrope = localFont({
  src: '../../../node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2',
  variable: '--font-manrope',
  weight: '200 800',
  display: 'swap',
})
const playfair = localFont({
  src: '../../../node_modules/@fontsource-variable/playfair-display/files/playfair-display-latin-wght-normal.woff2',
  variable: '--font-playfair',
  weight: '400 900',
  display: 'swap',
  adjustFontFallback: 'Times New Roman',
})

export const metadata: Metadata = {
  title: 'Reviewer workspace | Huurbaken',
  robots: { index: false, follow: false },
  icons: { icon: '/favicon.svg' },
}

export default function ReviewerLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${manrope.variable} ${playfair.variable}`}>
      <body>
        <a href="#reviewer-main" className="skip">
          Skip to content
        </a>
        <header className="site-header">
          <div className="wrap header-inner review-header">
            <Brand locale="en" home="Home" />
            <span className="review-tag">Reviewer workspace</span>
          </div>
        </header>
        {children}
        <footer className="wrap review-footer">
          Huurbaken is a fictional company. This workspace contains controlled
          fictional test data only.
        </footer>
      </body>
    </html>
  )
}
