import type { NextConfig } from 'next';

const isDevelopment = process.env.NODE_ENV === 'development';
const api = process.env.API_INTERNAL_URL ?? 'http://localhost:4000';

/** Everything a page needs comes from its own address, so nothing from elsewhere may run in it. */
const contentPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

const securityHeaders = [
  // Development tools need more than visitors do.
  ...(isDevelopment ? [] : [{ key: 'Content-Security-Policy', value: contentPolicy }]),
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
];

const config: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
  turbopack: { rules: { '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' } } },
  // The gateway compresses answers and sends these paths to the API. Development has no gateway.
  compress: isDevelopment,
  rewrites: async () =>
    isDevelopment ? ['api', 'uploads', 'samples'].map((name) => ({ source: `/${name}/:path*`, destination: `${api}/${name}/:path*` })) : [],
  headers: async () => [
    { source: '/:path*', headers: securityHeaders },
    { source: '/fonts/:file*.woff2', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
    { source: '/admin/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
  ],
};

export default config;
