import { NextRequest, NextResponse } from 'next/server'
import { adminHref, parseAdminLocale } from '@/lib/admin'
import { readBody } from '@/server/http/body'
import { allowLoginAttempt } from '@/server/admin/repository'
import {
  newAdminSession,
  adminClientKey,
  adminConfigured,
  adminCookie,
  sameOrigin,
  sessionSeconds,
  validCredentials,
} from '@/server/admin/session'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
const noStore = { 'Cache-Control': 'private, no-store, max-age=0' }

function redirect(path: string) {
  // A relative Location avoids trusting an incoming host for redirects.
  return new NextResponse(null, {
    status: 303,
    headers: { ...noStore, Location: path },
  })
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request))
    return new Response('Forbidden', { status: 403, headers: noStore })
  const type = request.headers
    .get('content-type')
    ?.split(';')[0]
    .trim()
    .toLowerCase()
  const encoding = request.headers.get('content-encoding')
  if (
    type !== 'application/x-www-form-urlencoded' ||
    (encoding && encoding.toLowerCase() !== 'identity')
  ) {
    return new Response('Unsupported media type', {
      status: 415,
      headers: noStore,
    })
  }
  if (Number(request.headers.get('content-length')) > 4096)
    return new Response('Too large', { status: 413, headers: noStore })
  let form: URLSearchParams
  try {
    const body = await readBody(request, 4096)
    if (body === null)
      return new Response('Too large', { status: 413, headers: noStore })
    form = new URLSearchParams(body)
  } catch {
    return new Response('Invalid request', { status: 400, headers: noStore })
  }
  const locale = parseAdminLocale(form.get('locale'))
  const loginPath = (error?: string) =>
    adminHref(locale, 'login', error ? { error } : undefined)
  const options = {
    httpOnly: true,
    sameSite: 'strict' as const,
    secure: process.env.VERCEL === '1' || request.nextUrl.protocol === 'https:',
    path: '/',
  }
  if (form.get('action') === 'logout') {
    const response = redirect(loginPath())
    response.cookies.set(adminCookie, '', { ...options, maxAge: 0 })
    return response
  }
  if (form.get('action') !== 'login')
    return new Response('Invalid request', { status: 400, headers: noStore })
  if (!adminConfigured()) return redirect(loginPath('unavailable'))
  try {
    if (!(await allowLoginAttempt(adminClientKey(request))))
      return redirect(loginPath('limited'))
    const username = form.get('username') ?? ''
    const password = form.get('password') ?? ''
    if (
      username.length > 100 ||
      password.length > 256 ||
      !validCredentials(username, password)
    ) {
      return redirect(loginPath('invalid'))
    }
    const response = redirect(adminHref(locale, 'enquiries'))
    response.cookies.set(adminCookie, newAdminSession(), {
      ...options,
      maxAge: sessionSeconds,
    })
    return response
  } catch {
    console.error('Huurbaken admin sign-in unavailable.')
    return redirect(loginPath('unavailable'))
  }
}
