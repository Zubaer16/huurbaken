import type { QueryConfig } from 'pg'
import { database } from '@/server/enquiries/database'

// pg supports per-query timeouts at runtime. Its QueryConfig type omits them.
type TimedQuery = QueryConfig & { query_timeout: number }

export const reviewLimit = 200

export type ReviewRow = {
  id: string
  created_at: Date
  locale: 'nl' | 'en'
  name: string
  email: string | null
  phone: string | null
  location: string
  property_type: string
}

// Shared by HTML and CSV. Never select arbitrary public submissions, even if
// they contain identical synthetic text. The DB constraint is a second guard.
export async function listReviewEnquiries() {
  const query: TimedQuery = {
    text: `SELECT id, created_at, locale, name, email, phone, location, property_type
           FROM enquiries WHERE is_review = true
           AND created_at >= now() - interval '7 days'
           ORDER BY created_at DESC, id DESC LIMIT $1`,
    values: [reviewLimit],
    query_timeout: 7000,
  }
  const { rows } = await database().query<ReviewRow>(query)
  return rows
}

// Atomic fixed window, backed by PostgreSQL across serverless instances.
// Six attempts (including successes) per client per 15 minutes.
export async function allowLoginAttempt(clientKey: string) {
  const query: TimedQuery = {
    text: `INSERT INTO reviewer_login_limits (client_key, window_start, attempts)
           VALUES ($1, now(), 1)
           ON CONFLICT (client_key) DO UPDATE SET
             attempts = CASE WHEN reviewer_login_limits.window_start <= now() - interval '15 minutes'
                             THEN 1 ELSE reviewer_login_limits.attempts + 1 END,
             window_start = CASE WHEN reviewer_login_limits.window_start <= now() - interval '15 minutes'
                                 THEN now() ELSE reviewer_login_limits.window_start END
           WHERE reviewer_login_limits.window_start <= now() - interval '15 minutes'
              OR reviewer_login_limits.attempts < 6
           RETURNING attempts`,
    values: [clientKey],
    query_timeout: 7000,
  }
  const { rowCount } = await database().query(query)
  return rowCount === 1
}
