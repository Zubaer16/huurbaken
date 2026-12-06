import type { NextRequest } from 'next/server'
import { reviewerCookie, reviewerSession } from '@/server/reviewer/session'
import { listReviewEnquiries } from '@/server/reviewer/repository'
import { reviewCsv } from '@/server/reviewer/csv'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
const noStore = {
  'Cache-Control': 'private, no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow',
}

export async function GET(request: NextRequest) {
  if (!reviewerSession(request.cookies.get(reviewerCookie)?.value)) {
    return new Response('Unauthorized', { status: 401, headers: noStore })
  }
  try {
    return new Response(reviewCsv(await listReviewEnquiries()), {
      headers: {
        ...noStore,
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition':
          'attachment; filename="huurbaken-review-enquiries.csv"',
      },
    })
  } catch {
    console.error('Huurbaken reviewer export unavailable.')
    return new Response('Export temporarily unavailable', {
      status: 503,
      headers: noStore,
    })
  }
}
