import { Pool } from "pg";
import type { Enquiry } from "@/lib/enquiry";

let pool: Pool | undefined;

export async function saveEnquiry(enquiry: Enquiry, clientKey: string) {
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

  const connection = await pool.connect();
  try {
    await connection.query("BEGIN");
    // Serialize submissions from one client across serverless instances.
    await connection.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [clientKey]);
    const existing = await connection.query("SELECT 1 FROM enquiries WHERE request_id = $1", [enquiry.requestId]);
    if (existing.rowCount) {
      await connection.query("COMMIT");
      return "duplicate";
    }
    const { rows } = await connection.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM enquiries
       WHERE client_key = $1 AND created_at > now() - interval '15 minutes'`, [clientKey],
    );
    if (rows[0].count >= 5) {
      await connection.query("ROLLBACK");
      return "limited";
    }
    const saved = await connection.query(
      `INSERT INTO enquiries (locale, name, email, phone, location, property_type, message, request_id, client_key)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (request_id) DO NOTHING`,
      [enquiry.locale, enquiry.name, enquiry.email || null, enquiry.phone || null, enquiry.location,
        enquiry.propertyType, enquiry.message || null, enquiry.requestId, clientKey],
    );
    await connection.query("COMMIT");
    return saved.rowCount ? "saved" : "duplicate";
  } catch (error) {
    await connection.query("ROLLBACK");
    throw error;
  } finally {
    connection.release();
  }
}
