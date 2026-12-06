import assert from 'node:assert/strict'
import { createHmac, randomUUID } from 'node:crypto'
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
const fixture = {
  name: 'Huurbaken Demo Owner',
  email: 'owner@example.com',
  phone: '',
  location: 'Leipzig (demo)',
  message: 'Fictional review enquiry.',
  website: '',
  propertyType: 'building',
  locale: 'nl',
}
const ids = []
const key = createHmac('sha256', secret)
  .update('reviewer-login-v1\0')
  .update('local')
  .digest('hex')
const endpoint = new URL('/api/enquiries', base)
const reviewEndpoint = new URL('/api/enquiries?review=1', base)
const sessionEndpoint = new URL('/api/reviewer/session', base)
const exportEndpoint = new URL('/api/reviewer/export', base)
function submit(url, payload, cookie = '') {
  return fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: base.origin,
      Cookie: cookie,
    },
    body: JSON.stringify(payload),
  })
}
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
    (await submit(reviewEndpoint, { ...fixture, requestId: randomUUID() }))
      .status,
    401,
  )
  assert.equal(
    (await loginForm('reviewer', password, 'https://wrong.example.com')).status,
    403,
  )
  const wrong = await loginForm('reviewer', 'wrong')
  assert.equal(wrong.status, 303)
  assert.match(wrong.headers.get('location') ?? '', /error=invalid/)
  assert.equal(wrong.headers.get('set-cookie'), null)

  // Even exact fixture values sent by the ordinary public route remain private.
  const publicId = randomUUID()
  ids.push(publicId)
  assert.equal(
    (
      await submit(endpoint, {
        ...fixture,
        requestId: publicId,
        is_review: true,
      })
    ).status,
    201,
  )
  assert.equal(
    (
      await client.query(
        'SELECT is_review FROM enquiries WHERE request_id=$1',
        [publicId],
      )
    ).rows[0].is_review,
    false,
  )
  await assert.rejects(
    client.query(
      "UPDATE enquiries SET is_review=true, name='Unapproved' WHERE request_id=$1",
      [publicId],
    ),
    { code: '23514' },
  )

  browser = await chromium.launch()
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  })
  const page = await context.newPage()
  await page.goto(new URL('/admin/enquiries', base).href)
  await expect(page).toHaveURL(/\/admin\/login/)
  await page.getByLabel('Username').fill('reviewer')
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(/\/admin\/enquiries/)
  await expect(page.getByText('No review enquiries yet.')).toBeVisible()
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
  assert.equal(
    (
      await submit(
        reviewEndpoint,
        {
          ...fixture,
          name: 'Not an approved fixture',
          requestId: randomUUID(),
        },
        cookie,
      )
    ).status,
    422,
  )
  assert.equal(
    (await submit(reviewEndpoint, { ...fixture, requestId: publicId }, cookie))
      .status,
    409,
  )
  for (const method of ['PUT', 'PATCH', 'DELETE'])
    assert.equal(
      (await fetch(exportEndpoint, { method, headers: { Cookie: cookie } }))
        .status,
      405,
    )

  for (const [locale, fill, send, success, back, property] of [
    [
      'nl',
      'Vul fictief voorbeeld in',
      'Verstuur aanvraag',
      'Uw aanvraag is ontvangen.',
      'Terug naar het reviewdashboard',
      'building',
    ],
    [
      'en',
      'Fill fictional sample',
      'Send enquiry',
      'Your enquiry has been received.',
      'Return to reviewer dashboard',
      'house',
    ],
  ]) {
    await page
      .getByRole('link', {
        name: locale === 'nl' ? 'Test Dutch form' : 'Test English form',
      })
      .click()
    await page.getByRole('button', { name: fill }).click()
    await page.locator('#propertyType').selectOption(property)
    const responsePromise = page.waitForResponse(
      (response) =>
        response.url().includes('/api/enquiries?review=1') &&
        response.request().method() === 'POST',
    )
    await page.getByRole('button', { name: send }).click()
    const response = await responsePromise
    ids.push(response.request().postDataJSON().requestId)
    assert.equal(response.status(), 201)
    await expect(page.getByRole('status')).toHaveText(success)
    await page.getByRole('link', { name: back }).click()
    await expect(
      page.getByRole('heading', { name: 'Saved review enquiries' }),
    ).toBeVisible()
    await expect(page.locator('.review-table tbody tr')).toHaveCount(
      locale === 'nl' ? 1 : 2,
    )
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 1,
      ),
    )
  }
  const stored = await client.query(
    'SELECT locale, is_review FROM enquiries WHERE request_id=ANY($1::uuid[]) ORDER BY is_review, locale',
    [ids],
  )
  assert.deepEqual(stored.rows, [
    { locale: 'nl', is_review: false },
    { locale: 'en', is_review: true },
    { locale: 'nl', is_review: true },
  ])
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
    'Reviewer auth, isolation, NL/EN browser persistence, CSV, logout and throttling passed.',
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
