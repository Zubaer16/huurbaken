import { cookies } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { adminCookie, adminSession } from '@/server/admin/session'
import { adminCopy, adminHref, type AdminQuery } from '@/lib/admin'
import { isLocale } from '@/lib/content'
import { AdminHeader } from '@/components/admin-header'

export const dynamic = 'force-dynamic'
export default async function AdminLogin({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<AdminQuery>
}) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  if (adminSession((await cookies()).get(adminCookie)?.value))
    redirect(adminHref(locale, 'enquiries'))
  const copy = adminCopy[locale]
  const { error } = await searchParams
  const knownError =
    typeof error === 'string' && Object.hasOwn(copy.errors, error)
      ? (error as keyof typeof copy.errors)
      : undefined
  const message = knownError ? copy.errors[knownError] : undefined
  return (
    <>
      <AdminHeader
        locale={locale}
        section="login"
        query={knownError ? { error: knownError } : undefined}
      />
      <main id="admin-main" tabIndex={-1} className="wrap admin-login">
        <p className="eyebrow">{copy.privateAccess}</p>
        <h1>{copy.loginTitle}</h1>
        <p>{copy.loginIntro}</p>
        <form
          className="admin-panel admin-login-form"
          method="post"
          action="/api/admin/session"
        >
          <input type="hidden" name="action" value="login" />
          <input type="hidden" name="locale" value={locale} />
          <label htmlFor="admin-username">
            {copy.username}
            <input
              id="admin-username"
              name="username"
              autoComplete="username"
              maxLength={100}
              required
            />
          </label>
          <label htmlFor="admin-password">
            {copy.password}
            <input
              id="admin-password"
              name="password"
              type="password"
              autoComplete="current-password"
              maxLength={256}
              required
            />
          </label>
          {message && (
            <p role="alert" className="admin-error">
              {message}
            </p>
          )}
          <button type="submit" className="button button-primary">
            {copy.signIn}
          </button>
        </form>
        <a className="text-link" href={`/${locale}`}>
          {copy.returnPublic}
        </a>
      </main>
    </>
  )
}
