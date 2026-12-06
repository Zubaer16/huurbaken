import { cookies } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { adminCookie, adminSession } from '@/server/admin/session'
import { listAdminEnquiries } from '@/server/admin/repository'
import {
  adminCopy,
  adminHref,
  pageNumbers,
  pageSizes,
  parsePagination,
  type AdminQuery,
} from '@/lib/admin'
import { isLocale } from '@/lib/content'
import { AdminHeader } from '@/components/admin-header'
import { EnquiryDetails } from '@/components/enquiry-details'

export const dynamic = 'force-dynamic'
export default async function AdminEnquiries({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<AdminQuery>
}) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  if (!adminSession((await cookies()).get(adminCookie)?.value))
    redirect(adminHref(locale, 'login'))
  const copy = adminCopy[locale]
  const { page: requested, pageSize } = parsePagination(await searchParams)
  let data: Awaited<ReturnType<typeof listAdminEnquiries>> | null = null
  try {
    data = await listAdminEnquiries(requested, pageSize)
  } catch {
    console.error('Huurbaken admin list unavailable.')
  }
  const page = data?.page ?? requested
  const query = { page, size: pageSize }
  const href = (number: number) =>
    adminHref(locale, 'enquiries', { page: number, size: pageSize })
  const fmt = new Intl.NumberFormat(locale === 'nl' ? 'nl-NL' : 'en-GB')
  const utc = new Intl.DateTimeFormat(locale === 'nl' ? 'nl-NL' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  })
  return (
    <>
      <AdminHeader locale={locale} section="enquiries" query={query} />
      <main id="admin-main" tabIndex={-1} className="wrap admin-main">
        <div className="admin-heading">
          <div>
            <p className="eyebrow">{copy.dashboardLabel}</p>
            <h1>{copy.heading}</h1>
            <p>{copy.intro}</p>
          </div>
          <form method="post" action="/api/admin/session">
            <input type="hidden" name="action" value="logout" />
            <input type="hidden" name="locale" value={locale} />
            <button className="button header-cta" type="submit">
              {copy.signOut}
            </button>
          </form>
        </div>
        <section
          className="admin-panel admin-list"
          aria-labelledby="admin-list-title"
        >
          <div className="admin-list-heading">
            <div>
              <h2 id="admin-list-title">{copy.saved}</h2>
              <p>
                {data === null
                  ? copy.unavailable
                  : `${copy.range(fmt.format(data.total ? data.offset + 1 : 0), fmt.format(data.offset + data.rows.length), fmt.format(data.total))} · ${copy.newest}`}
              </p>
            </div>
            <div className="admin-actions">
              <a className="button header-cta" href={href(page)}>
                {copy.refresh}
              </a>
              {data !== null && (
                <a
                  className="button button-primary"
                  href={`/api/admin/export?locale=${locale}`}
                >
                  {copy.download}
                </a>
              )}
            </div>
          </div>
          {data === null ? (
            <p role="alert" className="admin-error">
              {copy.retry}
            </p>
          ) : (
            <>
              {data.rows.length === 0 ? (
                <div className="admin-empty">
                  <h3>{copy.empty}</h3>
                </div>
              ) : (
                <div
                  className="admin-table-scroll"
                  role="region"
                  aria-label={copy.tableLabel}
                  tabIndex={0}
                >
                  <table className="admin-table">
                    <caption className="sr-only">{copy.caption}</caption>
                    <thead>
                      <tr>
                        {copy.headers.map((label) => (
                          <th scope="col" key={label}>
                            {label}
                          </th>
                        ))}
                        <th scope="col">{copy.actions}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.rows.map((row) => (
                        <tr key={row.id}>
                          <td>{row.name}</td>
                          <td>{row.email ?? '—'}</td>
                          <td>{row.phone ?? '—'}</td>
                          <td>{row.location}</td>
                          <td>
                            {copy.types[
                              row.property_type as keyof typeof copy.types
                            ] ?? row.property_type}
                          </td>
                          <td>{copy.languages[row.locale]}</td>
                          <td>
                            <time dateTime={row.created_at.toISOString()}>
                              {utc.format(row.created_at)}
                            </time>
                          </td>
                          <td>
                            <EnquiryDetails
                              name={row.name}
                              fields={copy.headers.map((label, index) => ({
                                label,
                                value: [
                                  row.name,
                                  row.email ?? '—',
                                  row.phone ?? '—',
                                  row.location,
                                  copy.types[
                                    row.property_type as keyof typeof copy.types
                                  ] ?? row.property_type,
                                  copy.languages[row.locale],
                                  utc.format(row.created_at),
                                ][index],
                              }))}
                              message={row.message}
                              labels={{
                                view: copy.viewDetails,
                                title: copy.detailsTitle,
                                message: copy.message,
                                empty: copy.noMessage,
                                close: copy.close,
                                readOnly: copy.readOnly,
                              }}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div className="admin-pagination">
                <form
                  className="admin-page-size"
                  method="get"
                  action={adminHref(locale, 'enquiries')}
                >
                  <input type="hidden" name="page" value="1" />
                  <label htmlFor="admin-page-size">{copy.perPage}</label>
                  <select
                    id="admin-page-size"
                    name="size"
                    defaultValue={String(pageSize)}
                  >
                    {pageSizes.map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                  <button type="submit" className="button header-cta">
                    {copy.apply}
                  </button>
                </form>
                <nav className="admin-pages" aria-label={copy.pagination}>
                  {page > 1 ? (
                    <a href={href(page - 1)} rel="prev">
                      {copy.previous}
                    </a>
                  ) : (
                    <span aria-disabled="true">{copy.previous}</span>
                  )}
                  {pageNumbers(page, data.pages).map((number) => (
                    <a
                      key={number}
                      href={href(number)}
                      aria-label={`${copy.page} ${number}`}
                      aria-current={number === page ? 'page' : undefined}
                    >
                      {fmt.format(number)}
                    </a>
                  ))}
                  {page < data.pages ? (
                    <a href={href(page + 1)} rel="next">
                      {copy.next}
                    </a>
                  ) : (
                    <span aria-disabled="true">{copy.next}</span>
                  )}
                </nav>
              </div>
            </>
          )}
        </section>
        <p className="admin-footnote">{copy.footnote}</p>
      </main>
    </>
  )
}
