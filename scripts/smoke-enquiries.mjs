import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import pg from "pg";

const base = new URL(process.env.TEST_SITE_URL ?? "http://localhost:3000");
const dbUrl = new URL(process.env.TEST_DATABASE_URL ?? "postgresql://localhost/huurbaken_test");

for (const url of [base, dbUrl]) {
  if (!["localhost", "127.0.0.1"].includes(url.hostname)) throw new Error("Run this smoke test against a local app and test database.");
}

async function submit(payload) {
  const response = await fetch(new URL("/api/enquiries", base), {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
  });
  await response.json();
  return response;
}

for (const locale of ["nl", "en"]) {
  const page = await fetch(new URL(`/${locale}`, base));
  assert.equal(page.status, 200);
  assert.match(await page.text(), new RegExp(`<html lang="${locale}"`));
}

const demo = {
  requestId: randomUUID(), name: "Demo Owner", email: "smoke@example.com", phone: "",
  location: "Leipzig", propertyType: "building", message: "Fictional test only", website: "", locale: "nl",
};

assert.equal((await submit({ ...demo, email: "" })).status, 400);
assert.equal((await submit({ ...demo, website: "bot" })).status, 400);

const attempts = await Promise.all([submit(demo), submit(demo)]);
assert.deepEqual(attempts.map(({ status }) => status).sort(), [200, 201]);

const ids = [demo.requestId];
for (let i = 0; i < 4; i++) {
  ids.push(randomUUID());
  assert.equal((await submit({ ...demo, requestId: ids.at(-1), locale: "en" })).status, 201);
}
const limited = await submit({ ...demo, requestId: randomUUID() });
assert.equal(limited.status, 429);
assert.equal(limited.headers.get("retry-after"), "900");

const client = new pg.Client({ connectionString: dbUrl.href });
try {
  await client.connect();
  const result = await client.query("SELECT locale FROM enquiries WHERE request_id = ANY($1::uuid[]) ORDER BY locale", [ids]);
  assert.deepEqual(result.rows.map(({ locale }) => locale), ["en", "en", "en", "en", "nl"]);
} finally {
  await client.end();
}
console.log("Both pages, validation, spam trap, concurrent retry, rate limit and database persistence passed.");
