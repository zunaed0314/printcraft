import { NextResponse, type NextRequest } from 'next/server';

const BETTER_AUTH_COOKIES = [
  'better-auth.session_token',
  '__Secure-better-auth.session_token',
] as const;

/**
 * Fast, optimistic route guard that runs at the Next.js Edge before protected pages render.
 *
 * Checks whether a Better Auth session cookie is present. If not, visitors are redirected
 * straight to `/login` without flashing protected UI.
 *
 * Real authentication and role authorization ALWAYS happen in the Express API
 * (and `<RequireRole>` checks `user.role` once `/api/account/me` loads).
 */
export function middleware(req: NextRequest) {
  const hasSessionCookie = BETTER_AUTH_COOKIES.some((name) => Boolean(req.cookies.get(name)?.value));

  if (!hasSessionCookie) {
    const loginUrl = req.nextUrl.clone();
    loginUrl.pathname = '/login';
    loginUrl.search = `?next=${encodeURIComponent(req.nextUrl.pathname)}`;
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/seller/:path*', '/customer/:path*', '/cart'],
};
