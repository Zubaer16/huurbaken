import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import {
  validCredentials,
  newAdminSession,
  adminSession,
  adminConfigured,
  sameOrigin,
  sessionSeconds,
} from '../src/server/admin/session.ts'
import { csvCell, adminCsv } from '../src/server/admin/csv.ts'
import {
  adminCopy,
  adminHref,
  parseAdminLocale,
  parsePagination,
  paginationFor,
  pageNumbers,
} from '../src/lib/admin.ts'
import { readBody } from '../src/server/http/body.ts'

const password = randomBytes(24).toString('hex')
const secret = randomBytes(32).toString('hex')

test('admin credentials, token integrity, expiry, rotation and fail-closed configuration', () => {
  process.env.ADMIN_PASSWORD = password
  process.env.ADMIN_SESSION_SECRET = secret
  assert.equal(adminConfigured(), true)
  assert.equal(validCredentials('admin', password), true)
  assert.equal(validCredentials('other', password), false)
  assert.equal(validCredentials('admin', 'wrong'), false)
  const token = newAdminSession(1000)
  assert.equal(adminSession(token, 1000), true)
  assert.equal(adminSession(token, 999), false)
  assert.equal(adminSession(token, 1000 + sessionSeconds - 1), true)
  assert.equal(adminSession(token, 1000 + sessionSeconds), false)
  assert.equal(
    adminSession(token.slice(0, -1) + (token.endsWith('A') ? 'B' : 'A'), 1000),
    false,
  )
  assert.equal(adminSession(undefined, 1000), false)
  assert.equal(adminSession('malformed', 1000), false)
  process.env.ADMIN_PASSWORD = randomBytes(24).toString('hex')
  assert.equal(adminSession(token, 1000), false)
  process.env.ADMIN_PASSWORD = password
  process.env.ADMIN_SESSION_SECRET = randomBytes(32).toString('hex')
  assert.equal(adminSession(token, 1000), false)
  delete process.env.ADMIN_SESSION_SECRET
  assert.equal(adminConfigured(), false)
  assert.equal(validCredentials('other', password), false)
  assert.equal(adminSession(token, 1000), false)
})

test('origin checks reject cross-site, sibling origin and missing origin', () => {
  const request = (origin, site) =>
    new Request('https://demo.example.com/api/admin/session', {
      method: 'POST',
      headers: {
        ...(origin ? { Origin: origin } : {}),
        ...(site ? { 'Sec-Fetch-Site': site } : {}),
      },
    })
  assert.equal(
    sameOrigin(request('https://demo.example.com', 'same-origin')),
    true,
  )
  assert.equal(
    sameOrigin(request('https://evil.example.org', 'cross-site')),
    false,
  )
  assert.equal(
    sameOrigin(request('https://other.example.com', 'same-site')),
    false,
  )
  assert.equal(sameOrigin(request()), false)
})

test('CSV quoting and formula neutralization', () => {
  assert.equal(csvCell('a,"b"'), '"a,""b"""')
  for (const value of [
    '=SUM(A1)',
    '+123',
    '-1',
    '@x',
    '  =x',
    '\tfoo',
    '\rfoo',
    '\nfoo',
    '\ufeff=x',
    '＝x',
  ])
    assert.equal(csvCell(value), `"'${value}"`)
  assert.equal(csvCell(null), '""')
  const rows = [
    {
      id: 'test',
      created_at: new Date('2026-01-01T00:00:00Z'),
      locale: 'nl',
      name: 'Demo',
      email: 'owner@example.com',
      phone: null,
      location: 'Leipzig',
      property_type: 'house',
      message: 'Two apartments, "both rented".',
    },
  ]
  const csv = adminCsv(rows, adminCopy.en)
  assert.match(csv, /^"Name","Email","Phone",/)
  assert.match(
    csv,
    /"Demo","owner@example.com","","Leipzig","House","Dutch","2026-01-01T00:00:00.000Z","Two apartments, ""both rented""."\r\n$/,
  )
  const nl = adminCsv(rows, adminCopy.nl)
  assert.match(nl, /^"Naam","E-mailadres","Telefoonnummer",/)
  assert.match(
    nl,
    /"Huis","Nederlands","2026-01-01T00:00:00.000Z","Two apartments, ""both rented""."\r\n$/,
  )
  assert.match(csv, /"Submitted \(UTC\)","Additional message"\r\n/)
  assert.match(nl, /"Ingediend \(UTC\)","Aanvullend bericht"\r\n/)
  assert.equal(adminCsv([], adminCopy.en).trimEnd().split('\r\n').length, 1)
})

test('bounded UTF-8 body reader accepts exact limit and rejects oversized or invalid bytes', async () => {
  assert.equal(
    await readBody(
      new Request('https://example.com', { method: 'POST', body: 'é' }),
      2,
    ),
    'é',
  )
  assert.equal(
    await readBody(
      new Request('https://example.com', { method: 'POST', body: 'é' }),
      1,
    ),
    null,
  )
  await assert.rejects(
    readBody(
      new Request('https://example.com', {
        method: 'POST',
        body: new Uint8Array([255]),
      }),
      2,
    ),
  )
})

test('pagination validates untrusted inputs, supports allowed sizes, and clamps empty/last pages', () => {
  assert.deepEqual(parsePagination({}), { page: 1, pageSize: 20 })
  for (const value of [
    '0',
    '-1',
    '1.5',
    '1e3',
    '999999999999999999999',
    ['2', '3'],
    '1;DROP TABLE enquiries',
  ])
    assert.deepEqual(parsePagination({ page: value, size: value }), {
      page: 1,
      pageSize: 20,
    })
  for (const size of [10, 20, 50, 100])
    assert.deepEqual(parsePagination({ page: '2', size: String(size) }), {
      page: 2,
      pageSize: size,
    })
  assert.deepEqual(paginationFor(0, 100, 20), { page: 1, pages: 1, offset: 0 })
  assert.deepEqual(paginationFor(207, 999, 20), {
    page: 11,
    pages: 11,
    offset: 200,
  })
  assert.deepEqual(paginationFor(20, 2, 20), { page: 1, pages: 1, offset: 0 })
  assert.deepEqual(pageNumbers(11, 11), [7, 8, 9, 10, 11])
  assert.deepEqual(pageNumbers(1, 2), [1, 2])
  assert.deepEqual(pageNumbers(5, 11), [3, 4, 5, 6, 7])
})

test('locale routes preserve pagination and allow only supported language codes', () => {
  assert.equal(parseAdminLocale('nl'), 'nl')
  assert.equal(parseAdminLocale('en'), 'en')
  assert.equal(parseAdminLocale('https://elsewhere.example'), 'en')
  assert.equal(
    adminHref('nl', 'enquiries', { page: 3, size: 50 }),
    '/admin/nl/enquiries?page=3&size=50',
  )
  assert.equal(
    adminHref('en', 'login', { error: 'invalid' }),
    '/admin/en/login?error=invalid',
  )
})

test('message CSV preserves text and line breaks, preserves literal markup and neutralizes formulas', () => {
  const row = {
    id: 'test',
    created_at: new Date('2026-01-01T00:00:00Z'),
    locale: 'en',
    name: 'Demo',
    email: null,
    phone: '1234567',
    location: 'Leipzig',
    property_type: 'building',
  }
  const cases = [
    [null, '""'],
    ['', '""'],
    [
      'First line\nSecond, "quoted" line',
      '"First line\nSecond, ""quoted"" line"',
    ],
    ['<script>text</script>', '"<script>text</script>"'],
    ['=1+1', `"'=1+1"`],
  ]
  for (const copy of [adminCopy.en, adminCopy.nl]) {
    for (const [message, expected] of cases) {
      assert.ok(
        adminCsv([{ ...row, message }], copy).endsWith(`,${expected}\r\n`),
      )
    }
  }
})
