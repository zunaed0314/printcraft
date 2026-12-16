'use client';
import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { DashboardShell, type NavItem } from '@/components/layout/DashboardShell';
import { api } from '@/lib/api';
import type { AdminStats } from '@/lib/types';

type AdminNavItem = Omit<NavItem, 'badge'> & { key: string };

/** Admin shell that decorates the navigation with live counters (pending seller requests, open reports...). */
export function AdminShell({ nav, children }: { nav: AdminNavItem[]; children: ReactNode }) {
  const stats = useQuery({
    queryKey: ['stats', 'admin'],
    queryFn: async () => (await api.get<AdminStats>('/admin/stats')).data,
    refetchInterval: 60_000,
  });
  const badges: Record<string, number | undefined> = {
    requests: stats.data?.pendingSellerRequests,
    custom: stats.data?.pendingCustomOrders,
    reports: stats.data?.openReports,
  };
  return (
    <DashboardShell title="Administrator" nav={nav.map(({ key, ...item }) => ({ ...item, badge: badges[key] }))}>
      {children}
    </DashboardShell>
  );
}
