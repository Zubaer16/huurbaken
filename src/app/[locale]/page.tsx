import { LanguageSwitch } from '@/components/language-switch'
import { notFound } from 'next/navigation'
import { Brand } from '@/components/brand'
import { EnquiryForm } from '@/components/enquiry-form'
import { MobileNav } from '@/components/mobile-nav'
import { PropertyIcon } from '@/components/property-icon'
import { content, isLocale } from '@/lib/content'

const anchors = ['#properties', '#process', '#faq']

export const dynamicParams = false

export default async function LandingPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const copy = content[locale]
  const menuItems = copy.nav.map((label, index) => ({
    href: anchors[index],
    label,
  }))

  return (
    <>
      <a className="skip" href="#main">
        {copy.skip}
      </a>
      <header className="site-header">
        <div className="wrap header-inner">
          <Brand locale={locale} home={copy.home} />
          <nav
            className="main-nav"
            aria-label={locale === 'nl' ? 'Hoofdnavigatie' : 'Main navigation'}
          >
            {copy.nav.map((label, i) => (
              <a key={label} href={anchors[i]}>
                {label}
              </a>
            ))}
          </nav>
          <div className="header-actions">
            <LanguageSwitch locale={locale} />
            <a href="#enquiry" className="button header-cta">
              {copy.cta}
            </a>
            <MobileNav
              label={copy.menu}
              items={[...menuItems, { href: '#enquiry', label: copy.cta }]}
            />
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <section className="wrap hero">
          <div className="hero-copy">
            <p className="eyebrow">{copy.eyebrow}</p>
            <h1>{copy.hero}</h1>
            <p className="hero-intro">{copy.intro}</p>
            <a className="button button-primary" href="#enquiry">
              {copy.cta}
            </a>
            <p className="hero-note">{copy.heroNote}</p>
          </div>
          <figure className="hero-image">
            <picture>
              <source
                type="image/avif"
                srcSet="/images/leipzig-v2-480.avif 480w, /images/leipzig-v2-640.avif 640w, /images/leipzig-v2-720.avif 720w, /images/leipzig-v2-768.avif 768w, /images/leipzig-v2-960.avif 960w, /images/leipzig-v2-1120.avif 1120w"
                sizes="(max-width: 760px) 90vw, (max-width: 1280px) 46vw, 620px"
              />
              <img
                src="/images/leipzig-v1-768.webp"
                srcSet="/images/leipzig-v1-480.webp 480w, /images/leipzig-v1-768.webp 768w, /images/leipzig-v1-1120.webp 1120w"
                sizes="(max-width: 760px) 90vw, (max-width: 1280px) 46vw, 620px"
                width={768}
                height={512}
                alt={copy.imageAlt}
                fetchPriority="high"
              />
            </picture>
            <figcaption>{copy.imageCaption}</figcaption>
          </figure>
        </section>
        <div className="principles">
          <ul className="wrap principles-inner">
            {copy.principles.map((item) => (
              <li key={item}>
                <span aria-hidden="true">✓</span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <section className="wrap section" id="properties" tabIndex={-1}>
          <p className="eyebrow">{copy.buyLabel}</p>
          <div className="split-heading">
            <h2>{copy.buyTitle}</h2>
            <p>{copy.buyIntro}</p>
          </div>
          <div className="property-grid">
            {copy.properties.map((property, index) => (
              <article key={property.title} className="property">
                <PropertyIcon index={index} />
                <h3>{property.title}</h3>
                <p>{property.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="process-section" id="process" tabIndex={-1}>
          <div className="wrap section process">
            <div>
              <p className="eyebrow">{copy.processLabel}</p>
              <h2>{copy.processTitle}</h2>
              <a className="text-link process-link" href="#enquiry">
                {copy.cta}
              </a>
            </div>
            <ol>
              {copy.steps.map((step, index) => (
                <li key={step.title}>
                  <span aria-hidden="true">{index + 1}</span>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="wrap section faq" id="faq" tabIndex={-1}>
          <h2>{copy.faqTitle}</h2>
          <div>
            {copy.faq.map(({ question, answer }) => (
              <details key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="contact-section" id="enquiry" tabIndex={-1}>
          <div className="wrap section contact">
            <div>
              <p className="eyebrow">{copy.contactLabel}</p>
              <h2>{copy.contactTitle}</h2>
              <p className="contact-intro">{copy.contactIntro}</p>
              <p className="enquiry-note">
                {copy.dataNotice} <a href="#privacy">{copy.privacyTitle}</a>
              </p>
            </div>
            <EnquiryForm locale={locale} copy={copy.form} />
          </div>
        </section>
      </main>
      <footer className="site-footer">
        <div className="wrap footer-inner">
          <Brand locale={locale} home={copy.home} />
          <p>{copy.footer}</p>
          <div className="footer-links">
            <a href="#enquiry">{copy.contactLabel}</a>
            <a href="#privacy">{copy.privacyTitle}</a>
          </div>
        </div>
        <div className="wrap footer-privacy" id="privacy" tabIndex={-1}>
          <h2>{copy.privacyTitle}</h2>
          <p>{copy.privacy}</p>
        </div>
      </footer>
    </>
  )
}
