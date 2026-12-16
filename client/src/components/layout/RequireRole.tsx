'use client';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { homeFor } from '@/lib/routes';
import type { Role } from '@/lib/types';
import { PageSpinner } from '../ui/Spinner';

export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (isLoading) return;
    if (!user) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    else if (user.role !== role) router.replace(homeFor(user.role));
  }, [user, isLoading, role, router, pathname]);

  if (isLoading || !user || user.role !== role) return <PageSpinner />;
  return <>{children}</>;
}
