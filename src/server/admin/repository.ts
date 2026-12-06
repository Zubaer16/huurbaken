import type { QueryConfig } from 'pg'
import { database } from '@/server/enquiries/database'
import { paginationFor, type PageSize } from '@/lib/admin'

type TimedQuery = QueryConfig & { query_timeout: number }
export type EnquiryRow = {
  id: string
  created_at: Date
  locale: 'nl' | 'en'
  name: string
  email: string | null
  phone: string | null
  location: string
  property_type: string
  message: string | null
}

const selectEnquiries = `SELECT id, created_at, locale, name, email, phone, location, property_type, message
  FROM enquiries ORDER BY created_at DESC, id DESC`

// Count and page use one read-only snapshot; no artificial age or row cap.
export async function listAdminEnquiries(
  requested: number,
  pageSize: PageSize,
) {
  const client = await database().connect()
  let discard = false
  try {
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
    await client.query("SET LOCAL statement_timeout = '5s'")
    const countQuery: TimedQuery = {
      text: 'SELECT count(*) AS total FROM enquiries',
      query_timeout: 7000,
    }
    const {
      rows: [count],
    } = await client.query<{ total: string }>(countQuery)
    const total = Number(count.total)
    if (!Number.isSafeInteger(total) || total < 0)
      throw new Error('Invalid count')
    const { page, pages, offset } = paginationFor(total, requested, pageSize)
    const query: TimedQuery = {
      text: `${selectEnquiries} LIMIT $1 OFFSET $2`,
      values: [pageSize, offset],
      query_timeout: 7000,
    }
    const { rows } = await client.query<EnquiryRow>(query)
    await client.query('COMMIT')
    return { rows, total, page, pages, offset, pageSize }
  } catch (error) {
    try {
      await client.query('ROLLBACK')
    } catch {
      discard = true
    }
    throw error
  } finally {
    client.release(discard)
  }
}

// CSV includes the entire stored dataset, not only the current page.
export async function listAllAdminEnquiries() {
  const query: TimedQuery = { text: selectEnquiries, query_timeout: 10000 }
  return (await database().query<EnquiryRow>(query)).rows
}

// Atomic fixed window, backed by PostgreSQL across serverless instances.
// Six attempts (including successes) per client per 15 minutes.
export async function allowLoginAttempt(clientKey: string) {
  const query: TimedQuery = {
    text: `INSERT INTO admin_login_limits (client_key, window_start, attempts)
           VALUES ($1, now(), 1)
           ON CONFLICT (client_key) DO UPDATE SET
             attempts = CASE WHEN admin_login_limits.window_start <= now() - interval '15 minutes'
                             THEN 1 ELSE admin_login_limits.attempts + 1 END,
             window_start = CASE WHEN admin_login_limits.window_start <= now() - interval '15 minutes'
                                 THEN now() ELSE admin_login_limits.window_start END
           WHERE admin_login_limits.window_start <= now() - interval '15 minutes'
              OR admin_login_limits.attempts < 6
           RETURNING attempts`,
    values: [clientKey],
    query_timeout: 7000,
  }
  const { rowCount } = await database().query(query)
  return rowCount === 1
}
