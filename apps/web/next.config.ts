import type { NextConfig } from 'next';

const apiOrigin = new URL(process.env.API_INTERNAL_URL ?? 'http://127.0.0.1:3001');
if (
  !['http:', 'https:'].includes(apiOrigin.protocol) ||
  apiOrigin.username ||
  apiOrigin.password ||
  apiOrigin.pathname !== '/' ||
  apiOrigin.search ||
  apiOrigin.hash
) {
  throw new Error('API_INTERNAL_URL debe contener únicamente el origen HTTP de la API.');
}

const config: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          {
            key: 'Content-Security-Policy',
            value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'",
          },
        ],
      },
      {
        // Only this public, non-interactive presentation may be embedded by our own origin.
        source: '/vista-previa/apariencia',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          {
            key: 'Content-Security-Policy',
            value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'",
          },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/api/docs/:path*',
        destination: apiOrigin.origin + '/api/docs/:path*',
      },
      {
        source: '/api/v1/:path*',
        destination: apiOrigin.origin + '/api/v1/:path*',
      },
    ];
  },
};

export default config;
