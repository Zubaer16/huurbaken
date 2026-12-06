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
          <p>
            Inspect saved fictional enquiries and verify the complete public
            form workflow.
          </p>
        </div>
        <form method="post" action="/api/reviewer/session">
          <input type="hidden" name="action" value="logout" />
          <button className="button header-cta" type="submit">
            Sign out
          </button>
        </form>
      </div>
      <section
        className="review-panel review-workflow"
        aria-labelledby="review-workflow-title"
      >
        <div>
          <h2 id="review-workflow-title">Try a fictional enquiry</h2>
          <p>
            Open either language, fill the approved sample, choose a property
            type, and submit. Return here to see the saved row. Ordinary public
            submissions are never shown in this shared workspace.
          </p>
        </div>
        <div className="review-actions">
          <a className="button button-primary" href="/nl?review=1#enquiry">
            Test Dutch form
          </a>
          <a className="button header-cta" href="/en?review=1#enquiry">
            Test English form
          </a>
        </div>
      </section>
      <section
        className="review-panel review-list"
        aria-labelledby="review-list-title"
      >
        <div className="review-list-heading">
          <div>
            <h2 id="review-list-title">Saved review enquiries</h2>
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
            <h3>No review enquiries yet.</h3>
            <p>
              Submit the approved fictional sample in Dutch or English to create
              the first record.
            </p>
          </div>
        ) : (
          <div
            className="review-table-scroll"
            role="region"
            aria-label="Saved review enquiries table"
            tabIndex={0}
          >
            <table className="review-table">
              <caption className="sr-only">
                Controlled fictional enquiries, ordered newest first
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
        The review account can only read and export the controlled sample
        dataset. No editing, deletion, or database console access is provided.
      </p>
    </main>
  )
}
