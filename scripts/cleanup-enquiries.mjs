import nextEnv from "@next/env";
import pg from "pg";

nextEnv.loadEnvConfig(process.cwd(), true);

const args = process.argv.slice(2);
if (args.length > 1 || (args.length === 1 && args[0] !== "--apply")) {
  throw new Error("Usage: npm run db:cleanup [-- --apply]");
}
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");

const apply = args[0] === "--apply";
const client = new pg.Client({ connectionString: process.env.DATABASE_URL, statement_timeout: 10_000 });
const expired = "created_at < now() - interval '7 days'";

try {
  await client.connect();
  if (apply) {
    const result = await client.query(`DELETE FROM enquiries WHERE ${expired}`);
    console.log(`Deleted ${result.rowCount} expired demo enquiries.`);
  } else {
    const { rows } = await client.query(`SELECT count(*) AS count FROM enquiries WHERE ${expired}`);
    console.log(`Dry run: ${rows[0].count} demo enquiries older than 7 days. Use --apply to delete them.`);
  }
} finally {
  await client.end();
}
