import type { NextConfig } from 'next'

const config: NextConfig = {
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          {
            key: 'Content-Security-Policy',
            value:
              "base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'",
          },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
      {
        source: '/admin/:path*',
        headers: [
          { key: 'Cache-Control', value: 'private, no-store, max-age=0' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
      {
        source: '/api/admin/:path*',
        headers: [
          { key: 'Cache-Control', value: 'private, no-store, max-age=0' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
    ]
  },
  async redirects() {
    return [
      { source: '/', destination: '/nl', permanent: false },
      {
        source: '/admin',
        destination: '/admin/en/enquiries',
        permanent: false,
      },
      {
        source: '/admin/enquiries',
        destination: '/admin/en/enquiries',
        permanent: false,
      },
      {
        source: '/admin/login',
        destination: '/admin/en/login',
        permanent: false,
      },
      {
        source: '/admin/:locale(en|nl)',
        destination: '/admin/:locale/enquiries',
        permanent: false,
      },
    ]
  },
}

export default config
