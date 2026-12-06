import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Brand } from "@/components/brand";
import { EnquiryForm } from "@/components/enquiry-form";
import { content, isLocale } from "@/lib/content";

const anchors = ["#properties", "#process", "#faq"];

export const dynamicParams = false;

export default async function LandingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const copy = content[locale];

  return (
    <>
      <a className="skip" href="#main">{copy.skip}</a>
      <header className="site-header">
        <div className="wrap header-inner">
          <Brand locale={locale} home={copy.home} />
          <nav className="main-nav" aria-label={locale === "nl" ? "Hoofdnavigatie" : "Main navigation"}>
            {copy.nav.map((label, i) => <a key={label} href={anchors[i]}>{label}</a>)}
          </nav>
          <div className="header-actions">
            <nav className="languages" aria-label={locale === "nl" ? "Taal" : "Language"}>
              <Link href="/nl" hrefLang="nl" lang="nl" aria-label="Nederlands" aria-current={locale === "nl" ? "page" : undefined}>NL</Link>
              <Link href="/en" hrefLang="en" lang="en" aria-label="English" aria-current={locale === "en" ? "page" : undefined}>EN</Link>
            </nav>
            <a href="#enquiry" className="button header-cta">{copy.cta}</a>
          </div>
        </div>
      </header>
      <main id="main">
        <section className="wrap hero">
          <div className="hero-copy">
            <p className="eyebrow">{copy.eyebrow}</p>
            <h1>{copy.hero}</h1>
            <p className="hero-intro">{copy.intro}</p>
            <a className="button button-primary" href="#enquiry">{copy.cta}</a>
          </div>
          <figure className="hero-image">
            <Image src="/images/leipzig.webp" alt={copy.imageAlt} fill preload sizes="(max-width: 760px) 94vw, (max-width: 1280px) 50vw, 620px" />
            <figcaption>{copy.imageCaption}</figcaption>
          </figure>
        </section>
        <div className="principles">
          <ul className="wrap principles-inner">{copy.principles.map((item) => <li key={item}><span aria-hidden="true">✓</span>{item}</li>)}</ul>
        </div>

        <section className="wrap section" id="properties">
          <p className="eyebrow">{copy.buyLabel}</p>
          <div className="split-heading"><h2>{copy.buyTitle}</h2><p>{copy.buyIntro}</p></div>
          <div className="property-grid">
            {copy.properties.map((property, index) => (
              <article key={property.title} className="property">
                <span aria-hidden="true" className={`property-icon property-icon-${index}`} />
                <h3>{property.title}</h3>
                <p>{property.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="process-section" id="process">
          <div className="wrap section process">
            <div><p className="eyebrow">{copy.processLabel}</p><h2>{copy.processTitle}</h2></div>
            <ol>{copy.steps.map((step, index) =>
              <li key={step.title}><span aria-hidden="true">{index + 1}</span><div><h3>{step.title}</h3><p>{step.body}</p></div></li>,
            )}</ol>
          </div>
        </section>

        <section className="wrap section faq" id="faq">
          <h2>{copy.faqTitle}</h2>
          <div>{copy.faq.map(({ question, answer }) =>
            <details key={question}><summary>{question}</summary><p>{answer}</p></details>,
          )}</div>
        </section>

        <section className="contact-section" id="enquiry">
          <div className="wrap section contact">
            <div>
              <p className="eyebrow">{copy.contactLabel}</p>
              <h2>{copy.contactTitle}</h2>
              <p className="contact-intro">{copy.contactIntro}</p>
              <p className="demo-note">{copy.demo}</p>
            </div>
            <EnquiryForm locale={locale} copy={copy.form} />
          </div>
        </section>
      </main>
      <footer className="site-footer"><div className="wrap footer-inner">
        <Brand locale={locale} home={copy.home} />
        <p>{copy.footer}</p>
        <small>{copy.fictional}</small>
      </div></footer>
    </>
  );
}
