'use client';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ArrowUpRight, ClipboardList, Palette, ShoppingBag, Store } from 'lucide-react';
import Link from 'next/link';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/api';
import { formatDate, formatMoney } from '@/lib/format';
import type { Order } from '@/lib/types';

export function CustomerOverview() {
  const { user } = useAuth();
  const recent = useQuery({
    queryKey: ['orders', 'recent'],
    queryFn: () => api.get<Order[]>('/orders', { limit: 5 }),
  });
  const incomplete = !user?.phone || !user?.address || !user?.area;

  const quickActions = [
    { href: '/design', label: 'Design a T-shirt', desc: 'Open print studio', icon: Palette },
    { href: '/shops', label: 'Browse shops', desc: 'Verified print houses', icon: Store },
    { href: '/cart', label: 'Shopping bag', desc: 'Review & checkout', icon: ShoppingBag },
    { href: '/customer/orders', label: 'Order history', desc: 'Track deliveries', icon: ClipboardList },
  ];

  return (
    <>
      <PageHeader
        title={`Hello, ${user?.name || user?.username}`}
        subtitle="Manage your custom designs, active orders, and delivery details."
        actions={
          <Link href="/design" className="btn btn-primary btn-sm px-4">
            New custom design
          </Link>
        }
      />

      {incomplete && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-box border border-warning/30 bg-warning/8 px-4 py-3.5 text-sm">
          <div className="flex items-center gap-2.5 text-[#8D550B]">
            <AlertTriangle size={16} className="shrink-0" />
            <span>Add your phone number, division, and address for one-click checkout.</span>
          </div>
          <Link href="/customer/profile" className="btn btn-outline btn-xs">
            Complete profile
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {quickActions.map(({ href, label, desc, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group flex items-start justify-between gap-3 rounded-box border border-base-300 bg-base-100 p-4 transition hover:border-base-content/35"
          >
            <div>
              <Icon size={18} className="text-primary" />
              <p className="mt-3 font-display text-sm font-bold text-base-content">{label}</p>
              <p className="mt-0.5 text-xs text-base-content/55">{desc}</p>
            </div>
            <ArrowUpRight
              size={15}
              className="shrink-0 text-base-content/25 transition group-hover:text-primary"
            />
          </Link>
        ))}
      </div>

      <section className="mt-9">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Recent orders</h2>
          <Link
            href="/customer/orders"
            className="text-xs font-medium text-base-content/60 hover:text-primary"
          >
            View all →
          </Link>
        </div>

        {recent.data?.data.length ? (
          <ul className="divide-y divide-base-300 overflow-hidden rounded-box border border-base-300 bg-base-100">
            {recent.data.data.map((o) => (
              <li
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-base-200/40"
              >
                <div className="min-w-0">
                  <p className="font-mono text-xs font-semibold text-base-content">
                    {o.orderNumber}
                  </p>
                  <p className="mt-0.5 truncate text-sm text-base-content/65">
                    {o.items[0]?.name}
                    {o.items.length > 1 ? ` +${o.items.length - 1} more` : ''} ·{' '}
                    {formatDate(o.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3.5">
                  <span className="font-mono text-sm font-semibold tabular-nums">
                    {formatMoney(o.totalPrice)}
                  </span>
                  <StatusBadge status={o.status} />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-box border border-dashed border-base-300 bg-base-100/70 p-8 text-center text-sm text-base-content/60">
            {recent.isPending
              ? 'Loading recent orders…'
              : 'No orders yet. Start by designing a tee or browsing verified print shops.'}
          </div>
        )}
      </section>
    </>
  );
}
