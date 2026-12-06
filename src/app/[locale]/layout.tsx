import "@fontsource-variable/manrope";
import "@fontsource-variable/playfair-display";
import "../globals.css";

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { content, isLocale, locales } from "@/lib/content";
import { siteUrl } from "@/lib/site";

type LayoutProps = {
  children: ReactNode;
  params: Promise<{ locale: string }>;
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Pick<LayoutProps, "params">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { title, description } = content[locale];
  return {
    metadataBase: siteUrl,
    title: `${title} | Huurbaken`,
    description,
    alternates: { canonical: `/${locale}`, languages: { nl: "/nl", en: "/en", "x-default": "/nl" } },
    openGraph: { title, description, siteName: "Huurbaken", locale: locale === "en" ? "en_GB" : "nl_NL",
      images: [{ url: "/images/leipzig.webp", alt: content[locale].imageAlt }] },
    icons: { icon: "/favicon.svg" },
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <html lang={locale}><body>{children}</body></html>;
}
