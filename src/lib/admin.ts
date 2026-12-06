import type { Locale } from './content'

export const adminCopy = {
  en: {
    title: 'Admin dashboard',
    skip: 'Skip to content',
    home: 'Home',
    language: 'Language',
    footer: 'Huurbaken · Authorized access only.',
    privateAccess: 'PRIVATE ACCESS',
    loginTitle: 'Sign in to view enquiries.',
    loginIntro:
      'Use your admin account to view saved enquiries and download a CSV.',
    username: 'Username',
    password: 'Password',
    signIn: 'Sign in',
    signOut: 'Sign out',
    returnPublic: 'Return to the public website',
    errors: {
      invalid: 'The admin credentials were not accepted. Please try again.',
      limited:
        'Too many sign-in attempts. Please wait 15 minutes before trying again.',
      unavailable:
        'Admin access is temporarily unavailable. Please contact the site operator.',
    },
    dashboardLabel: 'ADMIN DASHBOARD',
    heading: 'Property enquiries.',
    intro: 'View enquiries submitted through the public website.',
    saved: 'Saved enquiries',
    newest: 'Newest first',
    refresh: 'Refresh',
    download: 'Download CSV',
    unavailable: 'Database temporarily unavailable.',
    retry: 'We could not load enquiries. Refresh to retry.',
    empty: 'No enquiries yet.',
    tableLabel: 'Saved enquiries table',
    caption: 'Enquiries ordered newest first',
    headers: [
      'Name',
      'Email',
      'Phone',
      'Town or postcode',
      'Property type',
      'Submission language',
      'Submitted (UTC)',
    ],
    actions: 'Actions',
    viewDetails: 'View details',
    detailsTitle: 'Enquiry details',
    message: 'Additional message',
    noMessage: 'No additional message provided.',
    close: 'Close',
    readOnly: 'Read-only information',
    types: {
      apartment: 'Apartment',
      house: 'House',
      building: 'Apartment building',
      other: 'Other',
    },
    languages: { en: 'English', nl: 'Dutch' },
    pagination: 'Enquiry pages',
    perPage: 'Records per page',
    apply: 'Apply',
    previous: 'Previous',
    next: 'Next',
    page: 'Page',
    range: (start: string, end: string, total: string) =>
      `Showing ${start}–${end} of ${total}`,
    footnote:
      'Admin access is read-only. Enquiries can be viewed and exported, but not edited or deleted.',
    unauthorized: 'Unauthorized',
    exportError: 'Export temporarily unavailable',
  },
  nl: {
    title: 'Beheerdersdashboard',
    skip: 'Naar de inhoud',
    home: 'Startpagina',
    language: 'Taal',
    footer: 'Huurbaken · Alleen toegang voor bevoegden.',
    privateAccess: 'BESLOTEN TOEGANG',
    loginTitle: 'Log in om aanvragen te bekijken.',
    loginIntro:
      'Gebruik uw beheerdersaccount om opgeslagen aanvragen te bekijken en een CSV te downloaden.',
    username: 'Gebruikersnaam',
    password: 'Wachtwoord',
    signIn: 'Inloggen',
    signOut: 'Uitloggen',
    returnPublic: 'Terug naar de openbare website',
    errors: {
      invalid: 'De inloggegevens zijn onjuist. Probeer het opnieuw.',
      limited:
        'Te veel inlogpogingen. Wacht 15 minuten en probeer het opnieuw.',
      unavailable:
        'Beheerderstoegang is tijdelijk niet beschikbaar. Neem contact op met de beheerder van de site.',
    },
    dashboardLabel: 'BEHEERDERSDASHBOARD',
    heading: 'Vastgoedaanvragen.',
    intro: 'Bekijk aanvragen die via de openbare website zijn ingediend.',
    saved: 'Opgeslagen aanvragen',
    newest: 'Nieuwste eerst',
    refresh: 'Vernieuwen',
    download: 'CSV downloaden',
    unavailable: 'Database tijdelijk niet beschikbaar.',
    retry:
      'We konden de aanvragen niet laden. Vernieuw de pagina om het opnieuw te proberen.',
    empty: 'Nog geen aanvragen.',
    tableLabel: 'Tabel met opgeslagen aanvragen',
    caption: 'Aanvragen op datum, nieuwste eerst',
    headers: [
      'Naam',
      'E-mailadres',
      'Telefoonnummer',
      'Plaats of postcode',
      'Type pand',
      'Taal van aanvraag',
      'Ingediend (UTC)',
    ],
    actions: 'Acties',
    viewDetails: 'Details bekijken',
    detailsTitle: 'Aanvraagdetails',
    message: 'Aanvullend bericht',
    noMessage: 'Geen aanvullend bericht opgegeven.',
    close: 'Sluiten',
    readOnly: 'Alleen-lezen informatie',
    types: {
      apartment: 'Appartement',
      house: 'Huis',
      building: 'Woongebouw',
      other: 'Anders',
    },
    languages: { en: 'Engels', nl: 'Nederlands' },
    pagination: 'Paginering van aanvragen',
    perPage: 'Aanvragen per pagina',
    apply: 'Toepassen',
    previous: 'Vorige',
    next: 'Volgende',
    page: 'Pagina',
    range: (start: string, end: string, total: string) =>
      `${start}–${end} van ${total} weergegeven`,
    footnote:
      'Beheerderstoegang is alleen-lezen. U kunt aanvragen bekijken en exporteren, maar niet wijzigen of verwijderen.',
    unauthorized: 'Geen toegang',
    exportError: 'Export tijdelijk niet beschikbaar',
  },
} as const

export const pageSizes = [10, 20, 50, 100] as const
export type PageSize = (typeof pageSizes)[number]
export type AdminQuery = Record<string, string | string[] | undefined>
export function parseAdminLocale(value: unknown): Locale {
  return value === 'nl' ? 'nl' : 'en'
}
export function parsePagination(query: AdminQuery) {
  const raw = query.page
  const value = typeof raw === 'string' && /^\d+$/.test(raw) ? Number(raw) : 1
  const page = Number.isSafeInteger(value) && value > 0 ? value : 1
  const size = query.size
  const pageSize = pageSizes.find((n) => String(n) === size) ?? 20
  return { page, pageSize }
}
export function paginationFor(
  total: number,
  requested: number,
  pageSize: PageSize,
) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const page = Math.min(requested, pages)
  return { page, pages, offset: (page - 1) * pageSize }
}
export function pageNumbers(page: number, pages: number) {
  const start = Math.max(1, Math.min(page - 2, pages - 4))
  return Array.from({ length: Math.min(pages, 5) }, (_, index) => start + index)
}
export function adminHref(
  locale: Locale,
  section: 'login' | 'enquiries',
  query?: Record<string, string | number>,
) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query ?? {}))
    params.set(key, String(value))
  const search = params.toString()
  return `/admin/${locale}/${section}${search ? `?${search}` : ''}`
}
