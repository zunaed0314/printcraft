'use client';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Banknote, CheckCircle2, Clock, Package, Plus } from 'lucide-react';
import Link from 'next/link';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import type { SellerStats } from '@/lib/types';

export function SellerOverview() {
  const { user } = useAuth();
  const stats = useQuery({
    queryKey: ['stats', 'seller'],
    queryFn: async () => (await api.get<SellerStats>('/sellers/me/stats')).data,
  });
  const s = stats.data;

  return (
    <>
      <PageHeader
        title={user?.seller?.companyName ?? 'Your print shop'}
        subtitle="Storefront performance, fulfillment queue, and revenue summary."
        actions={
          <Link href="/seller/products/new" className="btn btn-primary btn-sm px-4">
            <Plus size={15} /> Add product
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Listed products" value={s?.products ?? '—'} icon={<Package />} />
        <StatCard
          label="Pending orders"
          value={s?.orders.pending ?? '—'}
          icon={<Clock />}
          tone="warning"
          hint="Awaiting your confirmation"
        />
        <StatCard
          label="Delivered"
          value={s?.orders.delivered ?? '—'}
          icon={<CheckCircle2 />}
          tone="accent"
          hint="Completed deliveries"
        />
        <StatCard
          label="Delivered revenue"
          value={s ? formatMoney(s.revenue) : '—'}
          icon={<Banknote />}
          tone="secondary"
          hint="Cash on delivery total"
        />
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <Link
          href="/seller/orders"
          className="group flex items-center justify-between rounded-box border border-base-300 bg-base-100 p-5 transition hover:border-base-content/35"
        >
          <div>
            <p className="font-display text-base font-bold">Fulfillment queue</p>
            <p className="mt-0.5 text-sm text-base-content/60">
              Confirm pending buyer orders and mark deliveries completed.
            </p>
          </div>
          <ArrowRight size={17} className="shrink-0 text-base-content/35 transition group-hover:translate-x-0.5 group-hover:text-primary" />
        </Link>

        <Link
          href="/seller/products"
          className="group flex items-center justify-between rounded-box border border-base-300 bg-base-100 p-5 transition hover:border-base-content/35"
        >
          <div>
            <p className="font-display text-base font-bold">Manage catalog</p>
            <p className="mt-0.5 text-sm text-base-content/60">
              Update garment pricing, sizes, colours, and storefront visibility.
            </p>
          </div>
          <ArrowRight size={17} className="shrink-0 text-base-content/35 transition group-hover:translate-x-0.5 group-hover:text-primary" />
        </Link>
      </div>
    </>
  );
}
