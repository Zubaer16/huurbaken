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
const password = process.env.ADMIN_PASSWORD
const secret = process.env.ADMIN_SESSION_SECRET
if (!password || password.length < 24 || !secret || secret.length < 32)
  throw new Error('Configure the local admin secrets first.')
const client = new pg.Client({ connectionString: dbUrl.href })
const ids = []
const seedIds = []
const sampleMessage =
  'Two rented homes, "both occupied". <script>not markup</script>'
const key = createHmac('sha256', secret)
  .update('admin-login-v1\0')
  .update('local')
  .digest('hex')
const endpoint = new URL('/api/enquiries', base)
const sessionEndpoint = new URL('/api/admin/session', base)
const exportEndpoint = new URL('/api/admin/export', base)
function loginForm(username, pass, origin = base.origin, locale = 'en') {
  return fetch(sessionEndpoint, {
    method: 'POST',
    redirect: 'manual',
    headers: { Origin: origin },
    body: new URLSearchParams({
      action: 'login',
      username,
      password: pass,
      locale,
    }),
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
  await client.query('DELETE FROM admin_login_limits WHERE client_key = $1', [
    key,
  ])
  const unauthenticated = await fetch(exportEndpoint)
  assert.equal(unauthenticated.status, 401)
  assert.equal((await fetch(new URL('/api/reviewer/export', base))).status, 404)
  assert.match(unauthenticated.headers.get('cache-control') ?? '', /no-store/)
  assert.equal(
    (await loginForm('admin', password, 'https://wrong.example.com')).status,
    403,
  )
  const wrong = await loginForm('admin', 'wrong', base.origin, 'nl')
  assert.equal(wrong.status, 303)
  assert.equal(wrong.headers.get('location'), '/admin/nl/login?error=invalid')
  assert.equal(wrong.headers.get('set-cookie'), null)

  browser = await chromium.launch()
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  })
  const page = await context.newPage()
  await page.goto(new URL('/admin/enquiries', base).href)
  await expect(page).toHaveURL(/\/admin\/en\/login/)
  for (const [locale, send, success, property] of [
    ['nl', 'Verstuur aanvraag', 'Uw aanvraag is ontvangen.', 'building'],
    ['en', 'Send enquiry', 'Your enquiry has been received.', 'house'],
  ]) {
    await page.goto(new URL(`/${locale}#enquiry`, base).href)
    assert.equal(
      (await context.cookies()).some(({ name }) => name === 'huurbaken_admin'),
      false,
    )
    await page.locator('#name').fill(`Demo owner ${locale.toUpperCase()}`)
    await page.locator('#email').fill(`owner-${locale}@example.com`)
    if (locale === 'nl') await page.locator('#phone').fill('+49 0000000000')
    await page.locator('#location').fill('Leipzig (demo)')
    await page.locator('#propertyType').selectOption(property)
    if (locale === 'en') await page.locator('#message').fill(sampleMessage)
    const responsePromise = page.waitForResponse(
      (response) =>
        response.url() === endpoint.href &&
        response.request().method() === 'POST',
    )
    await page.getByRole('button', { name: send }).click()
    const response = await responsePromise
    ids.push(response.request().postDataJSON().requestId)
    assert.equal(response.status(), 201)
    await expect(page.locator('#enquiry').getByRole('status')).toHaveText(
      success,
    )
  }

  const seed =
    await client.query(`INSERT INTO enquiries (created_at, locale, name, email, phone, location, property_type)
    SELECT now() - interval '8 days' - n * interval '1 second', 'en', 'Pagination test ' || n, 'page-' || n || '@example.com', NULL, 'Test location', 'apartment'
    FROM generate_series(1, 205) AS n RETURNING id`)
  seedIds.push(...seed.rows.map((row) => row.id))
  await page.goto(new URL('/admin/enquiries', base).href)
  await expect(page).toHaveURL(/\/admin\/en\/login/)
  await page.getByRole('link', { name: 'NL – Nederlands' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'nl')
  await expect(
    page.getByRole('heading', { name: 'Log in om aanvragen te bekijken.' }),
  ).toBeVisible()
  await page.getByRole('link', { name: 'EN – English' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await page.getByLabel('Username').fill('admin')
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(/\/admin\/en\/enquiries/)
  const displayed = page.locator('.admin-table tbody tr')
  await expect(displayed).toHaveCount(20)
  await expect(displayed.nth(0)).toContainText('Demo owner EN')
  await expect(displayed.nth(1)).toContainText('Demo owner NL')
  await expect(
    page.getByRole('columnheader', { name: 'Email', exact: true }),
  ).toBeVisible()
  await expect(
    page.getByRole('columnheader', { name: 'Phone', exact: true }),
  ).toBeVisible()
  await expect(displayed.nth(0).locator('td').nth(1)).toHaveText(
    'owner-en@example.com',
  )
  await expect(displayed.nth(0).locator('td').nth(2)).toHaveText('—')
  await expect(displayed.nth(1).locator('td').nth(1)).toHaveText(
    'owner-nl@example.com',
  )
  await expect(displayed.nth(1).locator('td').nth(2)).toHaveText(
    '+49 0000000000',
  )
  const detailsButton = displayed
    .nth(0)
    .getByRole('button', { name: 'View details: Demo owner EN' })
  await detailsButton.click()
  const details = page.getByRole('dialog', { name: 'Enquiry details' })
  await expect(details).toBeVisible()
  await expect(
    details.getByRole('heading', { name: 'Additional message' }),
  ).toBeVisible()
  await expect(details.getByText(sampleMessage, { exact: true })).toBeVisible()
  await expect(
    details.getByText('owner-en@example.com', { exact: true }),
  ).toBeVisible()
  await expect(details.locator('script')).toHaveCount(0)
  await expect(details.getByRole('button')).toHaveCount(1)
  const bounds = await details.boundingBox()
  assert.ok(
    bounds &&
      bounds.x >= 0 &&
      bounds.y >= 0 &&
      bounds.x + bounds.width <= 391 &&
      bounds.y + bounds.height <= 845,
  )
  await page.keyboard.press('Escape')
  await expect(details).not.toBeVisible()
  await expect(detailsButton).toBeFocused()
  await page.getByRole('link', { name: 'NL – Nederlands' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'nl')
  await displayed
    .nth(0)
    .getByRole('button', { name: 'Details bekijken: Demo owner EN' })
    .click()
  const nlDetails = page.getByRole('dialog', { name: 'Aanvraagdetails' })
  await expect(
    nlDetails.getByRole('heading', { name: 'Aanvullend bericht' }),
  ).toBeVisible()
  await expect(
    nlDetails.getByText(sampleMessage, { exact: true }),
  ).toBeVisible()
  await nlDetails.getByRole('button', { name: 'Sluiten' }).click()
  await expect(nlDetails).not.toBeVisible()
  await displayed
    .nth(1)
    .getByRole('button', { name: 'Details bekijken: Demo owner NL' })
    .click()
  await expect(
    nlDetails.getByText('Geen aanvullend bericht opgegeven.'),
  ).toBeVisible()
  await nlDetails.getByRole('button', { name: 'Sluiten' }).click()
  await page.getByRole('link', { name: 'EN – English' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(
    page.getByText('Showing 1–20 of 207 · Newest first'),
  ).toBeVisible()
  await page.getByRole('link', { name: 'Next', exact: true }).click()
  await expect(page).toHaveURL(/page=2&size=20/)
  await expect(displayed.nth(0)).toContainText('Pagination test 19')
  await page.getByRole('link', { name: 'NL – Nederlands' }).click()
  await expect(page).toHaveURL(/\/admin\/nl\/enquiries\?page=2&size=20/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'nl')
  await expect(
    page.getByRole('columnheader', { name: 'Telefoonnummer', exact: true }),
  ).toBeVisible()
  await expect(
    page.getByText('21–40 van 207 weergegeven · Nieuwste eerst'),
  ).toBeVisible()
  await page.getByRole('link', { name: 'Vernieuwen' }).click()
  await expect(page).toHaveURL(/page=2&size=20/)
  await page.getByLabel('Aanvragen per pagina').selectOption('50')
  await page.getByRole('button', { name: 'Toepassen' }).click()
  await expect(displayed).toHaveCount(50)
  await page.goto(new URL('/admin/nl/enquiries?page=999&size=100', base).href)
  await expect(displayed).toHaveCount(7)
  await expect(
    page.getByText('201–207 van 207 weergegeven · Nieuwste eerst'),
  ).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Pagina 3', exact: true }),
  ).toHaveAttribute('aria-current', 'page')
  await expect(page.getByText('Volgende', { exact: true })).toHaveAttribute(
    'aria-disabled',
    'true',
  )
  await page.goto(new URL('/admin/nl/enquiries?page=1&size=10', base).href)
  await expect(displayed).toHaveCount(10)
  await page.goto(new URL('/admin/en/enquiries?page=-1&size=999', base).href)
  await expect(displayed).toHaveCount(20)
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  )
  const session = (await context.cookies()).find(
    ({ name }) => name === 'huurbaken_admin',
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
    'SELECT locale, message FROM enquiries WHERE request_id=ANY($1::uuid[]) ORDER BY locale',
    [ids],
  )
  assert.deepEqual(stored.rows, [
    { locale: 'en', message: sampleMessage },
    { locale: 'nl', message: null },
  ])
  const csv = await fetch(exportEndpoint, { headers: { Cookie: cookie } })
  assert.equal(csv.status, 200)
  assert.match(csv.headers.get('cache-control') ?? '', /no-store/)
  assert.match(csv.headers.get('content-disposition') ?? '', /attachment/)
  const lines = (await csv.text()).trimEnd().split('\r\n')
  assert.equal(lines.length, 208)
  assert.match(lines[1], /"House","English",/)
  assert.match(lines[2], /"Apartment building","Dutch",/)
  assert.ok(lines[0].endsWith(',"Additional message"'))
  assert.ok(lines[1].endsWith(`,"${sampleMessage.replace(/"/g, '""')}"`))
  assert.ok(lines[2].endsWith(',""'))
  const dutchCsv = await fetch(new URL('/api/admin/export?locale=nl', base), {
    headers: { Cookie: cookie },
  })
  assert.equal(dutchCsv.status, 200)
  const nlLines = (await dutchCsv.text()).trimEnd().split('\r\n')
  assert.equal(nlLines.length, 208)
  assert.match(nlLines[0], /^"Naam","E-mailadres","Telefoonnummer",/)
  assert.match(nlLines[1], /"Huis","Engels",/)
  assert.ok(nlLines[0].endsWith(',"Aanvullend bericht"'))
  assert.ok(nlLines[1].endsWith(`,"${sampleMessage.replace(/"/g, '""')}"`))
  assert.ok(nlLines[2].endsWith(',""'))
  await page.getByRole('link', { name: 'NL – Nederlands' }).click()
  await page.getByRole('button', { name: 'Uitloggen' }).click()
  await expect(page).toHaveURL(/\/admin\/nl\/login/)
  assert.equal((await context.request.get(exportEndpoint.href)).status(), 401)
  // Two attempts already consumed (wrong password and browser sign-in).
  for (let i = 0; i < 4; i++)
    assert.match(
      (await loginForm('admin', 'wrong')).headers.get('location') ?? '',
      /error=invalid/,
    )
  assert.match(
    (await loginForm('admin', password)).headers.get('location') ?? '',
    /error=limited/,
  )
  console.log(
    'Admin auth, public NL/EN browser submissions, bilingual dashboard, 207-row pagination, bilingual read-only details and message, full localized CSV, logout and throttling passed.',
  )
} finally {
  if (browser) await browser.close()
  if (ids.length)
    await client.query(
      'DELETE FROM enquiries WHERE request_id=ANY($1::uuid[])',
      [ids],
    )
  if (seedIds.length)
    await client.query('DELETE FROM enquiries WHERE id=ANY($1::uuid[])', [
      seedIds,
    ])
  // Only the local test identifier; never clear arbitrary accounts.
  if (connected)
    await client.query('DELETE FROM admin_login_limits WHERE client_key=$1', [
      key,
    ])
  await client.end()
}
