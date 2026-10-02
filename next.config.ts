import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Old v1 URLs (doc 01): /faculty became Teach; v1 quests now live inside
  // courses, and their slugs don't map to item ids, so they land on the catalog.
  async redirects() {
    return [
      { source: '/faculty/:path*', destination: '/teach', permanent: false },
      { source: '/quest/:slug*', destination: '/courses', permanent: false },
    ];
  },
};

export default nextConfig;
