'use client';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Banknote, Clock, Flag, Palette, Star, UserCheck, Users } from 'lucide-react';
import Link from 'next/link';
import { ErrorState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import type { AdminStats } from '@/lib/types';

export function AdminOverview() {
  const stats = useQuery({
    queryKey: ['stats', 'admin'],
    queryFn: async () => (await api.get<AdminStats>('/admin/stats')).data,
  });
  const s = stats.data;
  if (stats.isError) {
    return <ErrorState message="Could not load platform statistics." onRetry={() => stats.refetch()} />;
  }

  const queues = [
    {
      href: '/admin/seller-requests',
      title: 'Seller verification queue',
      desc: 'Review uploaded trade licences and approve or reject new print shops.',
      count: s?.pendingSellerRequests ?? 0,
    },
    {
      href: '/admin/custom-orders',
      title: 'Custom studio orders',
      desc: 'Inspect customer T-shirt designs and confirm jobs for printing.',
      count: s?.pendingCustomOrders ?? 0,
    },
    {
      href: '/admin/reports',
      title: 'Open issue reports',
      desc: 'Respond to tickets filed by customers and print sellers.',
      count: s?.openReports ?? 0,
    },
  ];

  return (
    <>
      <PageHeader
        title="Platform overview"
        subtitle="Operational metrics and items waiting for admin review."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Seller requests"
          value={s?.pendingSellerRequests ?? '—'}
          icon={<UserCheck />}
          tone="warning"
          hint="Waiting for review"
        />
        <StatCard
          label="Custom orders"
          value={s?.pendingCustomOrders ?? '—'}
          icon={<Palette />}
          tone="primary"
          hint="Pending print approval"
        />
        <StatCard
          label="Open reports"
          value={s?.openReports ?? '—'}
          icon={<Flag />}
          tone="error"
          hint="Unresolved tickets"
        />
        <StatCard
          label="Delivered revenue"
          value={s ? formatMoney(s.revenue) : '—'}
          icon={<Banknote />}
          tone="accent"
          hint="Completed COD volume"
        />
        <StatCard label="Customers" value={s?.users.customer ?? '—'} icon={<Users />} />
        <StatCard
          label="Verified sellers"
          value={s?.users.seller ?? '—'}
          icon={<Users />}
          tone="secondary"
        />
        <StatCard
          label="Pending orders"
          value={s?.orders.pending ?? '—'}
          icon={<Clock />}
          tone="warning"
        />
        <StatCard
          label="Average rating"
          value={s?.rating.count ? `${s.rating.average.toFixed(1)} / 5` : '—'}
          icon={<Star />}
          hint={s ? `${s.rating.count} rating${s.rating.count === 1 ? '' : 's'}` : undefined}
          tone="secondary"
        />
      </div>

      <section className="mt-9">
        <h2 className="mb-3 font-display text-lg font-bold">Attention queues</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {queues.map((q) => (
            <Link
              key={q.href}
              href={q.href}
              className="group flex flex-col justify-between rounded-box border border-base-300 bg-base-100 p-5 transition hover:border-base-content/35"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-base-content">{q.title}</h3>
                  <span
                    className={`rounded px-2 py-0.5 font-mono text-xs font-semibold tabular-nums ${
                      q.count > 0
                        ? 'bg-primary/12 text-primary'
                        : 'bg-base-200 text-base-content/55'
                    }`}
                  >
                    {q.count}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-base-content/60">{q.desc}</p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-base-content/70 group-hover:text-primary">
                Open queue <ArrowRight size={13} />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
