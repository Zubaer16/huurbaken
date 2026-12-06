import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import {
  validCredentials,
  newReviewerSession,
  reviewerSession,
  reviewerConfigured,
  sameOrigin,
  sessionSeconds,
} from '../src/server/reviewer/session.ts'
import { csvCell, reviewCsv } from '../src/server/reviewer/csv.ts'
import { isReviewFixture, reviewFixture } from '../src/lib/review-fixture.ts'
import { readBody } from '../src/server/http/body.ts'

const password = randomBytes(24).toString('hex')
const secret = randomBytes(32).toString('hex')

test('reviewer credentials, token integrity, expiry, rotation and fail-closed configuration', () => {
  process.env.REVIEWER_PASSWORD = password
  process.env.REVIEWER_SESSION_SECRET = secret
  assert.equal(reviewerConfigured(), true)
  assert.equal(validCredentials('reviewer', password), true)
  assert.equal(validCredentials('admin', password), false)
  assert.equal(validCredentials('reviewer', 'wrong'), false)
  const token = newReviewerSession(1000)
  assert.equal(reviewerSession(token, 1000), true)
  assert.equal(reviewerSession(token, 999), false)
  assert.equal(reviewerSession(token, 1000 + sessionSeconds - 1), true)
  assert.equal(reviewerSession(token, 1000 + sessionSeconds), false)
  assert.equal(
    reviewerSession(
      token.slice(0, -1) + (token.endsWith('A') ? 'B' : 'A'),
      1000,
    ),
    false,
  )
  assert.equal(reviewerSession(undefined, 1000), false)
  assert.equal(reviewerSession('malformed', 1000), false)
  process.env.REVIEWER_PASSWORD = randomBytes(24).toString('hex')
  assert.equal(reviewerSession(token, 1000), false)
  process.env.REVIEWER_PASSWORD = password
  process.env.REVIEWER_SESSION_SECRET = randomBytes(32).toString('hex')
  assert.equal(reviewerSession(token, 1000), false)
  delete process.env.REVIEWER_SESSION_SECRET
  assert.equal(reviewerConfigured(), false)
  assert.equal(validCredentials('reviewer', password), false)
  assert.equal(reviewerSession(token, 1000), false)
})

test('origin checks reject cross-site, sibling origin and missing origin', () => {
  const request = (origin, site) =>
    new Request('https://demo.example.com/api/reviewer/session', {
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

test('only approved synthetic fields qualify for the review list', () => {
  assert.equal(isReviewFixture(reviewFixture), true)
  for (const key of Object.keys(reviewFixture))
    assert.equal(
      isReviewFixture({ ...reviewFixture, [key]: 'unapproved' }),
      false,
    )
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
  const csv = reviewCsv([
    {
      id: 'test',
      created_at: new Date('2026-01-01T00:00:00Z'),
      locale: 'nl',
      name: 'Demo',
      email: 'owner@example.com',
      phone: null,
      location: 'Leipzig',
      property_type: 'house',
    },
  ])
  assert.match(
    csv,
    /"Demo","owner@example.com","","Leipzig","house","nl","2026-01-01T00:00:00.000Z"\r\n$/,
  )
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
