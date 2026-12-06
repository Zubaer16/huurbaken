import type { MetadataRoute } from "next";
import { locales } from "@/lib/content";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const urls = Object.fromEntries(locales.map((locale) => [locale, new URL(`/${locale}`, siteUrl).href]));
  return locales.map((locale) => ({ url: urls[locale], alternates: { languages: urls } }));
}
