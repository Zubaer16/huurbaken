import { Pool } from "pg";
import type { Enquiry } from "./schema";

let pool: Pool | undefined;

export async function saveEnquiry(enquiry: Enquiry) {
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

  await pool.query(
    `INSERT INTO enquiries (locale, name, email, phone, location, property_type, message)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [enquiry.locale, enquiry.name, enquiry.email || null, enquiry.phone || null,
      enquiry.location, enquiry.propertyType, enquiry.message || null],
  );
}
