import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import pg from 'pg'

const base = new URL(process.env.TEST_SITE_URL ?? 'http://localhost:3000')
const dbUrl = new URL(
  process.env.TEST_DATABASE_URL ?? 'postgresql://localhost/huurbaken_test',
)
if (!dbUrl.pathname.endsWith('_test'))
  throw new Error('Use a dedicated database with a name ending in _test.')

for (const url of [base, dbUrl]) {
  if (!['localhost', '127.0.0.1'].includes(url.hostname))
    throw new Error(
      'Run this smoke test against a local app and test database.',
    )
}

async function submit(payload) {
  const response = await fetch(new URL('/api/enquiries', base), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  await response.json()
  return response
}

for (const locale of ['nl', 'en']) {
  const page = await fetch(new URL(`/${locale}`, base))
  assert.equal(page.status, 200)
  assert.match(await page.text(), new RegExp(`<html lang="${locale}"`))
}

const demo = {
  requestId: randomUUID(),
  name: 'Demo Owner',
  email: 'smoke@example.com',
  phone: '',
  location: 'Leipzig',
  propertyType: 'building',
  message: 'Fictional test only',
  website: '',
  locale: 'nl',
}

assert.equal((await submit({ ...demo, email: '' })).status, 400)
assert.equal((await submit({ ...demo, website: 'bot' })).status, 400)

const endpoint = new URL('/api/enquiries', base)
assert.equal((await fetch(endpoint)).status, 405)
assert.equal(
  (
    await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'name=Fictional',
    })
  ).status,
  415,
)
assert.equal(
  (
    await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: 'x'.repeat(8193),
    })
  ).status,
  413,
)
const streamed = new ReadableStream({
  start(controller) {
    for (const size of [4096, 4096, 1])
      controller.enqueue(new Uint8Array(size).fill(120))
    controller.close()
  },
})
assert.equal(
  (
    await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: streamed,
      duplex: 'half',
    })
  ).status,
  413,
)

const attempts = await Promise.all([submit(demo), submit(demo)])
assert.deepEqual(attempts.map(({ status }) => status).sort(), [200, 201])
assert.equal(
  (await submit({ ...demo, name: 'Different Fictional Owner' })).status,
  409,
)

const ids = [demo.requestId]
for (let i = 0; i < 4; i++) {
  ids.push(randomUUID())
  assert.equal(
    (await submit({ ...demo, requestId: ids.at(-1), locale: 'en' })).status,
    201,
  )
}
const limited = await submit({ ...demo, requestId: randomUUID() })
assert.equal(limited.status, 429)
assert.equal(limited.headers.get('retry-after'), '900')

const client = new pg.Client({ connectionString: dbUrl.href })
try {
  await client.connect()
  const result = await client.query(
    'SELECT locale FROM enquiries WHERE request_id = ANY($1::uuid[]) ORDER BY locale',
    [ids],
  )
  assert.deepEqual(
    result.rows.map(({ locale }) => locale),
    ['en', 'en', 'en', 'en', 'nl'],
  )

  await client.query(
    "UPDATE enquiries SET created_at = now() - interval '8 days' WHERE request_id = $1",
    [ids[0]],
  )
  const runCleanup = (...args) =>
    execFileSync(process.execPath, ['scripts/cleanup-enquiries.mjs', ...args], {
      encoding: 'utf8',
      env: { ...process.env, DATABASE_URL: dbUrl.href },
    })
  assert.match(runCleanup(), /Dry run: [1-9]/)
  assert.equal(
    (
      await client.query('SELECT 1 FROM enquiries WHERE request_id = $1', [
        ids[0],
      ])
    ).rowCount,
    1,
  )
  runCleanup('--apply')
  assert.equal(
    (
      await client.query('SELECT 1 FROM enquiries WHERE request_id = $1', [
        ids[0],
      ])
    ).rowCount,
    0,
  )
  assert.equal(
    (
      await client.query(
        'SELECT 1 FROM enquiries WHERE request_id = ANY($1::uuid[])',
        [ids.slice(1)],
      )
    ).rowCount,
    4,
  )
  // Leave the dedicated test database empty for the reviewer suite.
  await client.query(
    'DELETE FROM enquiries WHERE request_id = ANY($1::uuid[])',
    [ids],
  )
} finally {
  await client.end()
}
console.log(
  'HTTP methods, declared and streamed body limits, validation, idempotency, rate limiting, persistence and retention passed.',
)
