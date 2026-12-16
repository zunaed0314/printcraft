'use client';
import { useInfiniteQuery } from '@tanstack/react-query';
import { ArrowUpRight, BadgeCheck, MapPin, Search, Store } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { InfiniteSentinel } from '@/components/ui/InfiniteSentinel';
import { PageSpinner } from '@/components/ui/Spinner';
import { useDebounced } from '@/hooks/useDebounced';
import { useMeta } from '@/hooks/useMeta';
import { api } from '@/lib/api';
import type { Shop } from '@/lib/types';

const PAGE_SIZE = 12;

export function ShopList() {
  const [search, setSearch] = useState('');
  const [area, setArea] = useState('');
  const debounced = useDebounced(search);
  const { data: meta } = useMeta();

  const query = useInfiniteQuery({
    queryKey: ['shops', debounced, area],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) =>
      api.get<Shop[]>('/sellers', {
        page: pageParam,
        limit: PAGE_SIZE,
        search: debounced,
        area,
      }),
    getNextPageParam: (last) => (last.meta?.hasNext ? last.meta.page + 1 : undefined),
  });

  const shops = query.data?.pages.flatMap((p) => p.data) ?? [];
  const total = query.data?.pages[0]?.meta?.total;

  return (
    <div>
      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex w-full flex-wrap gap-2.5 sm:w-auto">
          <div className="relative w-full sm:w-72">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base-content/45"
            />
            <input
              className="input input-sm h-10 w-full pl-9 text-sm"
              placeholder="Search shop name…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search shops"
            />
          </div>
          <select
            className="select select-sm h-10 w-full text-sm sm:w-48"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            aria-label="Filter by area"
          >
            <option value="">All divisions</option>
            {meta?.areas.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </div>

        {typeof total === 'number' && (
          <p className="font-mono text-xs text-base-content/55 tabular-nums">
            {total} verified shop{total === 1 ? '' : 's'}
          </p>
        )}
      </div>

      <div className="mt-7">
        {query.isPending ? (
          <PageSpinner />
        ) : query.isError ? (
          <ErrorState message="Could not load shops." onRetry={() => query.refetch()} />
        ) : shops.length === 0 ? (
          <EmptyState
            title="No shops found"
            hint="Try clearing your division filter or searching another name."
            icon={<Store size={32} />}
          />
        ) : (
          <>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {shops.map((shop) => {
                const initials = shop.seller.companyName
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((word) => word[0])
                  .join('')
                  .toUpperCase();

                return (
                  <li key={shop.id}>
                    <Link
                      href={`/shops/${shop.id}`}
                      className="group flex h-full flex-col justify-between rounded-box border border-base-300 bg-base-100 p-5 transition hover:border-base-content/35"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="grid size-11 shrink-0 place-items-center rounded-[6px] border border-base-300 bg-[#EFECE5] font-display text-sm font-bold text-base-content">
                              {initials}
                            </span>
                            <div className="min-w-0">
                              <h2 className="truncate font-display text-base font-bold text-base-content group-hover:text-primary">
                                {shop.seller.companyName}
                              </h2>
                              <p className="mt-0.5 flex items-center gap-1 text-xs text-base-content/60">
                                <MapPin size={12} /> {shop.area ?? 'Bangladesh'}
                              </p>
                            </div>
                          </div>
                          <ArrowUpRight
                            size={16}
                            className="shrink-0 text-base-content/30 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
                          />
                        </div>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-base-300 pt-3.5 text-xs">
                        <span className="inline-flex items-center gap-1 text-success">
                          <BadgeCheck size={14} /> Verified printer
                        </span>
                        <span className="font-mono font-medium tabular-nums text-base-content/70">
                          {shop.productCount} {shop.productCount === 1 ? 'design' : 'designs'}
                        </span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <InfiniteSentinel
              hasMore={!!query.hasNextPage}
              loading={query.isFetchingNextPage}
              onVisible={() => query.fetchNextPage()}
            />
          </>
        )}
      </div>
    </div>
  );
}
