import { Pool } from 'pg'
import { supabaseCa } from './supabase-ca'

let pool: Pool | undefined

function connectionOptions() {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) throw new Error('Missing database connection.')

  const endpoint = new URL(connectionString)
  if (!endpoint.hostname.endsWith('.pooler.supabase.com'))
    return { connectionString }

  // node-postgres lets URI SSL options override the explicit TLS configuration.
  for (const option of ['ssl', 'sslmode', 'sslcert', 'sslkey', 'sslrootcert']) {
    endpoint.searchParams.delete(option)
  }
  return {
    connectionString: endpoint.href,
    ssl: { ca: supabaseCa, rejectUnauthorized: true },
  }
}

export function database() {
  if (!pool) {
    pool = new Pool({
      ...connectionOptions(),
      max: 3,
      idleTimeoutMillis: 5000,
      connectionTimeoutMillis: 7000,
    })
    pool.on('error', () =>
      console.error('Huurbaken database connection closed unexpectedly.'),
    )
  }
  return pool
}
