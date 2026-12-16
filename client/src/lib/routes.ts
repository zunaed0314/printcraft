import type { Role } from './types';

/** Returns the default dashboard path for each PrintCraft role. */
export function homeFor(role: Role): string {
  if (role === 'admin') return '/admin';
  if (role === 'seller') return '/seller';
  return '/customer';
}

/**
 * Only allows same-site relative paths as post-login redirects.
 * Prevents open-redirect attacks like `/login?next=https://evil.example`.
 */
export function safeNextPath(next: string | null): string | null {
  if (!next || !next.startsWith('/') || next.startsWith('//')) return null;
  return next;
}
