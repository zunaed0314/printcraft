import { createAuthClient } from 'better-auth/react';
import { inferAdditionalFields, usernameClient } from 'better-auth/client/plugins';

/**
 * Better Auth client used across the Next.js frontend for:
 * - Sign up (`authClient.signUp.email`)
 * - Sign in (`authClient.signIn.email`, `authClient.signIn.username`)
 * - Google OAuth (`authClient.signIn.social({ provider: 'google' })`)
 * - Profile updates (`authClient.updateUser`, `authClient.changeEmail`)
 * - Password changes & sessions (`authClient.changePassword`, `authClient.signOut`, `authClient.revokeOtherSessions`)
 *
 * Notice we do not hardcode `baseURL`: requests go to `/api/auth/*` on the same
 * origin and Next.js proxies them to the Express backend (see `client/next.config.ts`).
 */
export const authClient = createAuthClient({
  basePath: '/api/auth',
  plugins: [
    usernameClient(),
    inferAdditionalFields({
      user: {
        role: { type: 'string', required: false, input: false },
        isActive: { type: 'boolean', required: false, input: false },
        phone: { type: 'string', required: false, input: true },
        address: { type: 'string', required: false, input: true },
        area: { type: 'string', required: false, input: true },
      },
    }),
  ],
});

/** Extracts a clean user-facing message from a Better Auth error object. */
export function betterAuthErrorMessage(
  error: { message?: string | null; statusText?: string | null } | null | undefined,
  fallback = 'Authentication request failed',
): string {
  return error?.message || error?.statusText || fallback;
}
