import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { reviewerCookie, reviewerSession } from '@/server/reviewer/session'

export const dynamic = 'force-dynamic'

const errors: Record<string, string> = {
  invalid: 'The reviewer credentials were not accepted. Please try again.',
  limited:
    'Too many sign-in attempts. Please wait 15 minutes before trying again.',
  unavailable:
    'Reviewer access is temporarily unavailable. Please contact the demo operator.',
}

export default async function ReviewerLogin({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>
}) {
  if (reviewerSession((await cookies()).get(reviewerCookie)?.value))
    redirect('/admin/enquiries')
  const { error } = await searchParams
  const message =
    typeof error === 'string' && Object.hasOwn(errors, error)
      ? errors[error]
      : undefined
  return (
    <main id="reviewer-main" tabIndex={-1} className="wrap review-login">
      <p className="eyebrow">PRIVATE DEMO ACCESS</p>
      <h1>Review the enquiry workflow.</h1>
      <p>
        Sign in with the dedicated reviewer account supplied in the submission
        instructions. No real contact information is required.
      </p>
      <form
        className="review-panel review-login-form"
        method="post"
        action="/api/reviewer/session"
      >
        <input type="hidden" name="action" value="login" />
        <label htmlFor="reviewer-username">
          Username
          <input
            id="reviewer-username"
            name="username"
            autoComplete="username"
            maxLength={100}
            required
          />
        </label>
        <label htmlFor="reviewer-password">
          Password
          <input
            id="reviewer-password"
            name="password"
            type="password"
            autoComplete="current-password"
            maxLength={256}
            required
          />
        </label>
        {message && (
          <p role="alert" className="review-error">
            {message}
          </p>
        )}
        <button type="submit" className="button button-primary">
          Sign in
        </button>
      </form>
      <a className="text-link" href="/en">
        Return to the public website
      </a>
    </main>
  )
}
