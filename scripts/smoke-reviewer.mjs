import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import nextEnv from '@next/env'
import { chromium, expect } from '@playwright/test'
import pg from 'pg'

nextEnv.loadEnvConfig(process.cwd(), true)
const base = new URL(process.env.TEST_SITE_URL ?? 'http://localhost:3000')
const dbUrl = new URL(
  process.env.TEST_DATABASE_URL ?? 'postgresql://localhost/huurbaken_test',
)
if (
  ![base, dbUrl].every((url) =>
    ['localhost', '127.0.0.1'].includes(url.hostname),
  ) ||
  !dbUrl.pathname.endsWith('_test')
) {
  throw new Error('Use a dedicated local app and database ending in _test.')
}
const password = process.env.REVIEWER_PASSWORD
const secret = process.env.REVIEWER_SESSION_SECRET
if (!password || password.length < 24 || !secret || secret.length < 32)
  throw new Error('Configure the local reviewer secrets first.')
const client = new pg.Client({ connectionString: dbUrl.href })
const ids = []
const key = createHmac('sha256', secret)
  .update('reviewer-login-v1\0')
  .update('local')
  .digest('hex')
const endpoint = new URL('/api/enquiries', base)
const sessionEndpoint = new URL('/api/reviewer/session', base)
const exportEndpoint = new URL('/api/reviewer/export', base)
function loginForm(username, pass, origin = base.origin) {
  return fetch(sessionEndpoint, {
    method: 'POST',
    redirect: 'manual',
    headers: { Origin: origin },
    body: new URLSearchParams({ action: 'login', username, password: pass }),
  })
}
let browser
let connected = false
try {
  await client.connect()
  connected = true
  assert.equal(
    (await client.query('SELECT count(*)::int AS count FROM enquiries')).rows[0]
      .count,
    0,
    'Use an empty dedicated test database.',
  )
  await client.query(
    'DELETE FROM reviewer_login_limits WHERE client_key = $1',
    [key],
  )
  const unauthenticated = await fetch(exportEndpoint)
  assert.equal(unauthenticated.status, 401)
  assert.match(unauthenticated.headers.get('cache-control') ?? '', /no-store/)
  assert.equal(
    (await loginForm('reviewer', password, 'https://wrong.example.com')).status,
    403,
  )
  const wrong = await loginForm('reviewer', 'wrong')
  assert.equal(wrong.status, 303)
  assert.match(wrong.headers.get('location') ?? '', /error=invalid/)
  assert.equal(wrong.headers.get('set-cookie'), null)

  browser = await chromium.launch()
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  })
  const page = await context.newPage()
  await page.goto(new URL('/admin/enquiries', base).href)
  await expect(page).toHaveURL(/\/admin\/login/)
  for (const [locale, send, success, property] of [
    ['nl', 'Verstuur aanvraag', 'Uw aanvraag is ontvangen.', 'building'],
    ['en', 'Send enquiry', 'Your enquiry has been received.', 'house'],
  ]) {
    await page.goto(new URL(`/${locale}#enquiry`, base).href)
    assert.equal(
      (await context.cookies()).some(({ name }) => name === 'huurbaken_reviewer'),
      false,
    )
    await page.locator('#name').fill(`Demo owner ${locale.toUpperCase()}`)
    await page.locator('#email').fill(`owner-${locale}@example.com`)
    await page.locator('#location').fill('Leipzig (demo)')
    await page.locator('#propertyType').selectOption(property)
    const responsePromise = page.waitForResponse(
      (response) =>
        response.url() === endpoint.href &&
        response.request().method() === 'POST',
    )
    await page.getByRole('button', { name: send }).click()
    const response = await responsePromise
    ids.push(response.request().postDataJSON().requestId)
    assert.equal(response.status(), 201)
    await expect(page.locator('#enquiry').getByRole('status')).toHaveText(success)
  }

  await page.goto(new URL('/admin/enquiries', base).href)
  await expect(page).toHaveURL(/\/admin\/login/)
  await page.getByLabel('Username').fill('reviewer')
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(/\/admin\/enquiries/)
  const displayed = page.locator('.review-table tbody tr')
  await expect(displayed).toHaveCount(2)
  await expect(displayed.nth(0)).toContainText('Demo owner EN')
  await expect(displayed.nth(1)).toContainText('Demo owner NL')
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  )
  const session = (await context.cookies()).find(
    ({ name }) => name === 'huurbaken_reviewer',
  )
  assert.ok(session?.httpOnly)
  assert.equal(session.sameSite, 'Strict')
  const cookie = `${session.name}=${session.value}`
  assert.equal(
    (
      await fetch(exportEndpoint, {
        headers: { Cookie: `${session.name}=invalid` },
      })
    ).status,
    401,
  )
  for (const method of ['PUT', 'PATCH', 'DELETE'])
    assert.equal(
      (await fetch(exportEndpoint, { method, headers: { Cookie: cookie } }))
        .status,
      405,
    )

  const stored = await client.query(
    'SELECT locale FROM enquiries WHERE request_id=ANY($1::uuid[]) ORDER BY locale',
    [ids],
  )
  assert.deepEqual(stored.rows, [{ locale: 'en' }, { locale: 'nl' }])
  const csv = await fetch(exportEndpoint, { headers: { Cookie: cookie } })
  assert.equal(csv.status, 200)
  assert.match(csv.headers.get('cache-control') ?? '', /no-store/)
  assert.match(csv.headers.get('content-disposition') ?? '', /attachment/)
  const lines = (await csv.text()).trimEnd().split('\r\n')
  assert.equal(lines.length, 3)
  assert.match(lines[1], /"house","en",/)
  assert.match(lines[2], /"building","nl",/)
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/admin\/login/)
  assert.equal((await context.request.get(exportEndpoint.href)).status(), 401)
  // Two attempts already consumed (wrong password and browser sign-in).
  for (let i = 0; i < 4; i++)
    assert.match(
      (await loginForm('reviewer', 'wrong')).headers.get('location') ?? '',
      /error=invalid/,
    )
  assert.match(
    (await loginForm('reviewer', password)).headers.get('location') ?? '',
    /error=limited/,
  )
  console.log(
    'Reviewer auth, public NL/EN browser submissions, dashboard visibility, CSV, logout and throttling passed.',
  )
} finally {
  if (browser) await browser.close()
  if (ids.length)
    await client.query(
      'DELETE FROM enquiries WHERE request_id=ANY($1::uuid[])',
      [ids],
    )
  // Only the local test identifier; never clear arbitrary accounts.
  if (connected)
    await client.query(
      'DELETE FROM reviewer_login_limits WHERE client_key=$1',
      [key],
    )
  await client.end()
}
