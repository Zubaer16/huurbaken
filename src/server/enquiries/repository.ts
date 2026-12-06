import { Pool } from "pg";
import type { Enquiry } from "@/lib/enquiry";

let pool: Pool | undefined;

export async function saveEnquiry(enquiry: Enquiry & { requestId: string }, clientKey: string) {
  if (!process.env.DATABASE_URL) throw new Error("Missing database connection.");
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 3,
      idleTimeoutMillis: 5000,
      connectionTimeoutMillis: 7000,
    });
    pool.on("error", () => console.error("Huurbaken database connection closed unexpectedly."));
  }

  const values = [enquiry.requestId, enquiry.locale, enquiry.name, enquiry.email || null,
    enquiry.phone || null, enquiry.location, enquiry.propertyType, enquiry.message || null];
  const connection = await pool.connect();
  let discardConnection = false;

  try {
    await connection.query("BEGIN");
    await connection.query("SET LOCAL lock_timeout = '2s'");
    await connection.query("SET LOCAL statement_timeout = '5s'");
    // Separate lock namespaces let concurrent retries and per-client writes serialize independently.
    await connection.query("SELECT pg_advisory_xact_lock(1, hashtext($1))", [enquiry.requestId]);

    const prior = await connection.query<{ matches: boolean }>(
      `SELECT ROW(locale, name, email, phone, location, property_type, message)
        IS NOT DISTINCT FROM ROW($2::text, $3::text, $4::text, $5::text, $6::text, $7::text, $8::text) AS matches
       FROM enquiries WHERE request_id = $1`,
      values,
    );
    if (prior.rows.length) {
      await connection.query("COMMIT");
      return prior.rows[0].matches ? "duplicate" : "conflict";
    }

    await connection.query("SELECT pg_advisory_xact_lock(2, hashtext($1))", [clientKey]);
    const recent = await connection.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM enquiries
       WHERE client_key = $1 AND created_at > now() - interval '15 minutes'`, [clientKey],
    );
    if (recent.rows[0].count >= 5) {
      await connection.query("COMMIT");
      return "limited";
    }

    await connection.query(
      `INSERT INTO enquiries (request_id, locale, name, email, phone, location, property_type, message, client_key)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [...values, clientKey],
    );
    await connection.query("COMMIT");
    return "saved";
  } catch (error) {
    try {
      await connection.query("ROLLBACK");
    } catch {
      // Do not return a potentially broken connection to the pool.
      discardConnection = true;
    }
    throw error;
  } finally {
    connection.release(discardConnection);
  }
}
