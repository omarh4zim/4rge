import type { NextConfig } from 'next';

function origin(url: string | undefined): string | null {
  try {
    return url ? new URL(url).origin : null;
  } catch {
    return null;
  }
}

/**
 * Security headers (doc 07). R4 sets the framing rules: the app itself can't be
 * framed, and it may only frame the run frame (student code, separate origin,
 * doc 13 §2) and Supabase Storage (PDF materials). The full strict CSP
 * (scripts, connect, Monaco workers) is R9 hardening.
 */
const frameSrc = [
  "'self'",
  origin(process.env.NEXT_PUBLIC_RUN_FRAME_ORIGIN),
  // Only Storage's signed URLs (PDF materials), not the whole Supabase origin.
  origin(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    `${origin(process.env.NEXT_PUBLIC_SUPABASE_URL)}/storage/v1/object/sign/`,
].filter(Boolean);

const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: [
      `frame-src ${frameSrc.join(' ')}`,
      "frame-ancestors 'none'",
      "object-src 'none'",
      "base-uri 'self'",
    ].join('; '),
  },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
];

const nextConfig: NextConfig = {
  // Old v1 URLs (doc 01): /faculty became Teach; v1 quests now live inside
  // courses, and their slugs don't map to item ids, so they land on the catalog.
  async redirects() {
    return [
      { source: '/faculty/:path*', destination: '/teach', permanent: false },
      { source: '/quest/:slug*', destination: '/courses', permanent: false },
    ];
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;
