import type { NextConfig } from 'next';

/**
 * The browser only ever talks to THIS origin. Next.js proxies `/api/*` (including
 * Better Auth routes at `/api/auth/*` and dev-only `/uploads/*`) to the Express server.
 * That keeps auth cookies first-party — no CORS headaches and full Safari/Firefox support.
 */
const API_URL = (process.env.API_URL ?? 'http://localhost:5000').replace(/\/$/, '');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async rewrites() {
    return [
      { source: '/api/:path*', destination: `${API_URL}/api/:path*` },
      { source: '/uploads/:path*', destination: `${API_URL}/uploads/:path*` },
    ];
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
    ],
  },
};

export default nextConfig;
