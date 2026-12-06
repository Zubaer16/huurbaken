import { readdir, readFile } from "node:fs/promises";
import nextEnv from "@next/env";
import pg from "pg";

nextEnv.loadEnvConfig(process.cwd(), true);
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");

const directory = new URL("../db/migrations/", import.meta.url);
const migrations = (await readdir(directory)).filter((file) => file.endsWith(".sql")).sort();
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });

try {
  await client.connect();
  for (const migration of migrations) {
    await client.query(await readFile(new URL(migration, directory), "utf8"));
    console.log(`Applied ${migration}.`);
  }
} finally {
  await client.end();
}
