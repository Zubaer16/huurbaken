import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { reviewerCookie, reviewerSession } from '@/server/reviewer/session'
import {
  listReviewEnquiries,
  reviewLimit,
  type ReviewRow,
} from '@/server/reviewer/repository'

export const dynamic = 'force-dynamic'
const types: Record<string, string> = {
  apartment: 'Apartment',
  house: 'House',
  building: 'Apartment building',
  other: 'Other',
}
const utc = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
})

export default async function ReviewerEnquiries() {
  if (!reviewerSession((await cookies()).get(reviewerCookie)?.value))
    redirect('/admin/login')
  let rows: ReviewRow[] | null = null
  try {
    rows = await listReviewEnquiries()
  } catch {
    console.error('Huurbaken reviewer list unavailable.')
  }
  return (
    <main id="reviewer-main" tabIndex={-1} className="wrap review-main">
      <div className="review-heading">
        <div>
          <p className="eyebrow">READ-ONLY REVIEW</p>
          <h1>Property enquiries.</h1>
          <p>View enquiries submitted through the public website.</p>
        </div>
        <form method="post" action="/api/reviewer/session">
          <input type="hidden" name="action" value="logout" />
          <button className="button header-cta" type="submit">
            Sign out
          </button>
        </form>
      </div>
      <section
        className="review-panel review-list"
        aria-labelledby="review-list-title"
      >
        <div className="review-list-heading">
          <div>
            <h2 id="review-list-title">Saved enquiries</h2>
            <p>
              {rows === null
                ? 'Database temporarily unavailable.'
                : `${rows.length} ${rows.length === 1 ? 'record' : 'records'} shown · newest first · latest ${reviewLimit} within seven days`}
            </p>
          </div>
          <div className="review-actions">
            <a className="button header-cta" href="/admin/enquiries">
              Refresh
            </a>
            {rows !== null && (
              <a className="button button-primary" href="/api/reviewer/export">
                Download CSV
              </a>
            )}
          </div>
        </div>
        {rows === null ? (
          <p role="alert" className="review-error">
            We could not load enquiries. Refresh to retry.
          </p>
        ) : rows.length === 0 ? (
          <div className="review-empty">
            <h3>No enquiries yet.</h3>
          </div>
        ) : (
          <div
            className="review-table-scroll"
            role="region"
            aria-label="Saved enquiries table"
            tabIndex={0}
          >
            <table className="review-table">
              <caption className="sr-only">
                Enquiries ordered newest first
              </caption>
              <thead>
                <tr>
                  {[
                    'Name',
                    'Email / phone',
                    'Town or postcode',
                    'Property type',
                    'Language',
                    'Submitted (UTC)',
                  ].map((label) => (
                    <th scope="col" key={label}>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>{row.name}</td>
                    <td>
                      {row.email ?? '—'}
                      {row.phone && (
                        <>
                          <br />
                          {row.phone}
                        </>
                      )}
                    </td>
                    <td>{row.location}</td>
                    <td>{types[row.property_type] ?? row.property_type}</td>
                    <td>{row.locale.toUpperCase()}</td>
                    <td>
                      <time dateTime={row.created_at.toISOString()}>
                        {utc.format(row.created_at)}
                      </time>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <p className="review-footnote">
        The review account has read-only access to the enquiry list and CSV export.
      </p>
    </main>
  )
}
