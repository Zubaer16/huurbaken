import {
  createHmac,
  createHash,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto'

export const reviewerCookie = 'huurbaken_reviewer'
export const sessionSeconds = 8 * 60 * 60
export const reviewerUsername = 'reviewer'

function config() {
  const password = process.env.REVIEWER_PASSWORD
  const secret = process.env.REVIEWER_SESSION_SECRET
  if (
    !password ||
    password.length < 24 ||
    password.length > 256 ||
    !secret ||
    Buffer.byteLength(secret) < 32 ||
    password === secret
  )
    return null
  return { password, secret }
}

export function reviewerConfigured() {
  return config() !== null
}

const digest = (value: string) => createHash('sha256').update(value).digest()

export function validCredentials(username: string, password: string) {
  const settings = config()
  if (!settings) return false
  const userOK = timingSafeEqual(digest(username), digest(reviewerUsername))
  const passwordOK = timingSafeEqual(
    digest(password),
    digest(settings.password),
  )
  return userOK && passwordOK
}

// Binding the signing key to both secrets makes rotating either invalidate sessions.
function signature(
  payload: string,
  settings: NonNullable<ReturnType<typeof config>>,
) {
  const key = createHmac('sha256', settings.secret)
    .update('reviewer-session-v1\0')
    .update(settings.password)
    .digest()
  return createHmac('sha256', key).update(payload).digest('base64url')
}

export function newReviewerSession(now = Math.floor(Date.now() / 1000)) {
  const settings = config()
  if (!settings) throw new Error('Reviewer access is not configured.')
  const payload = `${now + sessionSeconds}.${randomBytes(24).toString('base64url')}`
  return `${payload}.${signature(payload, settings)}`
}

export function reviewerSession(
  token: string | undefined,
  now = Math.floor(Date.now() / 1000),
) {
  const settings = config()
  if (
    !settings ||
    !token ||
    !/^\d{1,12}\.[A-Za-z0-9_-]{32}\.[A-Za-z0-9_-]{43}$/.test(token)
  )
    return false
  const [expiry, nonce, mac] = token.split('.')
  const expires = Number(expiry)
  if (expires <= now || expires > now + sessionSeconds) return false
  return timingSafeEqual(
    Buffer.from(mac),
    Buffer.from(signature(`${expiry}.${nonce}`, settings)),
  )
}

export function sameOrigin(request: Request) {
  if (
    ['cross-site', 'same-site'].includes(
      request.headers.get('sec-fetch-site') ?? '',
    )
  )
    return false
  const origin = request.headers.get('origin')
  if (!origin) return false
  const url = new URL(request.url)
  if (origin === url.origin) return true
  // Next's self-hosted request URL can use the bound host rather than Host.
  // On Vercel the public transport is HTTPS. Never trust forwarded host values.
  const host = request.headers.get('host')
  return Boolean(
    host &&
    origin ===
      `${process.env.VERCEL === '1' ? 'https:' : url.protocol}//${host}`,
  )
}

export function reviewerClientKey(request: Request) {
  const settings = config()
  const ip =
    process.env.VERCEL === '1'
      ? request.headers.get('x-vercel-forwarded-for')
      : 'local'
  if (!settings || !ip) throw new Error('Reviewer rate limit unavailable.')
  return createHmac('sha256', settings.secret)
    .update('reviewer-login-v1\0')
    .update(ip)
    .digest('hex')
}
