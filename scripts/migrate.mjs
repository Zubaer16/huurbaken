import { readFile } from "node:fs/promises";
import nextEnv from "@next/env";
import pg from "pg";

nextEnv.loadEnvConfig(process.cwd(), true);
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
const sql = await readFile(new URL("../db/migrations/001_enquiries.sql", import.meta.url), "utf8");

try {
  await client.connect();
  await client.query(sql);
  console.log("Enquiries migration applied.");
} finally {
  await client.end();
}
