import type { NextRequest } from 'next/server'
import { adminCookie, adminSession } from '@/server/admin/session'
import { listAllAdminEnquiries } from '@/server/admin/repository'
import { adminCsv } from '@/server/admin/csv'
import { adminCopy, parseAdminLocale } from '@/lib/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
const noStore = {
  'Cache-Control': 'private, no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow',
}
export async function GET(request: NextRequest) {
  const locale = parseAdminLocale(request.nextUrl.searchParams.get('locale'))
  const copy = adminCopy[locale]
  if (!adminSession(request.cookies.get(adminCookie)?.value))
    return new Response(copy.unauthorized, { status: 401, headers: noStore })
  try {
    return new Response(adminCsv(await listAllAdminEnquiries(), copy), {
      headers: {
        ...noStore,
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="huurbaken-enquiries-${locale}.csv"`,
      },
    })
  } catch {
    console.error('Huurbaken admin export unavailable.')
    return new Response(copy.exportError, { status: 503, headers: noStore })
  }
}
