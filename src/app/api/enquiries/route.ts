import type { NextRequest } from 'next/server'
import { readBody } from '@/server/http/body'
import { isReviewFixture } from '@/lib/review-fixture'
import {
  reviewerSession,
  reviewerCookie,
  sameOrigin,
} from '@/server/reviewer/session'
import { createHmac, randomUUID } from 'node:crypto'
import { enquirySchema } from '@/lib/enquiry'
import { saveEnquiry } from '@/server/enquiries/repository'

const maxBodyBytes = 8192

function json(body: object, status: number, headers?: Record<string, string>) {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', ...headers },
  })
}

export async function POST(request: NextRequest) {
  const encoding = request.headers.get('content-encoding')
  if (
    (encoding && encoding.toLowerCase() !== 'identity') ||
    request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !==
      'application/json'
  ) {
    return json({ error: 'invalid' }, 415)
  }
  if (request.headers.get('sec-fetch-site') === 'cross-site')
    return json({ error: 'invalid' }, 403)
  if (Number(request.headers.get('content-length')) > maxBodyBytes)
    return json({ error: 'too_large' }, 413)

  const isReview = request.nextUrl.searchParams.get('review') === '1'
  if (
    isReview &&
    (!sameOrigin(request) ||
      !reviewerSession(request.cookies.get(reviewerCookie)?.value))
  ) {
    return json({ error: 'review_auth' }, 401)
  }

  let payload: unknown
  try {
    const raw = await readBody(request, maxBodyBytes)
    if (raw === null) return json({ error: 'too_large' }, 413)
    payload = JSON.parse(raw)
  } catch {
    return json({ error: 'invalid' }, 400)
  }

  const result = enquirySchema.safeParse(payload)
  if (!result.success) {
    const fields = [
      ...new Set(
        result.error.issues.map((issue) => String(issue.path[0] ?? '')),
      ),
    ]
    return json({ error: 'invalid', fields }, 400)
  }
  if (result.data.website) return json({ error: 'invalid' }, 400)

  if (isReview && !isReviewFixture(result.data))
    return json({ error: 'review_fixture' }, 422)

  try {
    const secret = process.env.ENQUIRY_RATE_LIMIT_SECRET
    if (!secret) throw new Error('Missing enquiry rate limit secret.')
    const ip =
      process.env.VERCEL === '1'
        ? request.headers.get('x-vercel-forwarded-for')
        : 'local'
    if (!ip) throw new Error('Missing Vercel client identifier.')
    const clientKey = createHmac('sha256', secret).update(ip).digest('hex')

    const outcome = await saveEnquiry(
      { ...result.data, requestId: result.data.requestId ?? randomUUID() },
      clientKey,
      isReview,
    )
    if (outcome === 'limited')
      return json({ error: 'limited' }, 429, { 'Retry-After': '900' })
    if (outcome === 'conflict') return json({ error: 'conflict' }, 409)
    return json({ ok: true }, outcome === 'saved' ? 201 : 200)
  } catch {
    console.error('Huurbaken enquiry could not be stored.')
    return json({ error: 'unavailable' }, 503)
  }
}
