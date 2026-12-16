'use client';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { ArrowLeft, BadgeCheck, MapPin, PackageOpen, Search } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { InfiniteSentinel } from '@/components/ui/InfiniteSentinel';
import { PageSpinner } from '@/components/ui/Spinner';
import { useDebounced } from '@/hooks/useDebounced';
import { useMeta } from '@/hooks/useMeta';
import { api } from '@/lib/api';
import type { Product, Shop } from '@/lib/types';
import { ProductCard } from './ProductCard';

const PAGE_SIZE = 12;

export function ShopProducts({ sellerId }: { sellerId: string }) {
  const [search, setSearch] = useState('');
  const [size, setSize] = useState('');
  const [sort, setSort] = useState('newest');
  const [maxPrice, setMaxPrice] = useState('');
  const debouncedSearch = useDebounced(search);
  const debouncedPrice = useDebounced(maxPrice, 500);
  const { data: meta } = useMeta();

  const shop = useQuery({
    queryKey: ['shop', sellerId],
    queryFn: async () => (await api.get<Shop>(`/sellers/${sellerId}`)).data,
  });

  const products = useInfiniteQuery({
    queryKey: ['shop-products', sellerId, debouncedSearch, size, sort, debouncedPrice],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      api.get<Product[]>('/products', {
        seller: sellerId,
        page: pageParam,
        limit: PAGE_SIZE,
        search: debouncedSearch,
        size,
        sort,
        maxPrice: debouncedPrice ? Number(debouncedPrice) : undefined,
      }),
    getNextPageParam: (last) => (last.meta?.hasNext ? last.meta.page + 1 : undefined),
  });

  const items = products.data?.pages.flatMap((p) => p.data) ?? [];
  const total = products.data?.pages[0]?.meta?.total;

  if (shop.isError) {
    return (
      <EmptyState
        title="Shop not found"
        hint="This storefront may have been deactivated or removed."
        action={
          <Link href="/shops" className="btn btn-neutral btn-sm">
            Back to all shops
          </Link>
        }
      />
    );
  }

  return (
    <div>
      <Link
        href="/shops"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-base-content/60 transition hover:text-base-content"
      >
        <ArrowLeft size={14} /> All verified shops
      </Link>

      {/* Storefront Header */}
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-b border-base-300 pb-6">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              {shop.data?.seller.companyName ?? (
                <span className="skeleton inline-block h-9 w-60 align-middle" />
              )}
            </h1>
            {shop.data && (
              <span className="inline-flex items-center gap-1 rounded border border-success/25 bg-success/8 px-2 py-0.5 font-mono text-[11px] font-medium text-success">
                <BadgeCheck size={13} /> Verified
              </span>
            )}
          </div>
          {shop.data && (
            <p className="mt-2 flex flex-wrap items-center gap-3 text-sm text-base-content/60">
              <span className="inline-flex items-center gap-1">
                <MapPin size={14} /> {shop.data.area ?? 'Bangladesh'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-xs tabular-nums">
                {shop.data.productCount} {shop.data.productCount === 1 ? 'product' : 'products'} in
                catalog
              </span>
            </p>
          )}
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex w-full flex-wrap gap-2.5 lg:w-auto">
          <div className="relative w-full sm:w-64">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base-content/45"
            />
            <input
              className="input input-sm h-10 w-full pl-9 text-sm"
              placeholder="Search products…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search products"
            />
          </div>
          <select
            className="select select-sm h-10 w-full text-sm sm:w-36"
            value={size}
            onChange={(e) => setSize(e.target.value)}
            aria-label="Size"
          >
            <option value="">Any size</option>
            {meta?.sizes.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <input
            className="input input-sm h-10 w-full text-sm sm:w-36"
            type="number"
            min={0}
            placeholder="Max ৳ price"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            aria-label="Maximum price"
          />
          <select
            className="select select-sm h-10 w-full text-sm sm:w-44"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort"
          >
            <option value="newest">Newest first</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
          </select>
        </div>

        {typeof total === 'number' && (
          <p className="font-mono text-xs tabular-nums text-base-content/55">
            {total} result{total === 1 ? '' : 's'}
          </p>
        )}
      </div>

      <div className="mt-7">
        {products.isPending ? (
          <PageSpinner />
        ) : products.isError ? (
          <ErrorState message="Could not load products." onRetry={() => products.refetch()} />
        ) : items.length === 0 ? (
          <EmptyState
            title="No products match"
            hint="Clear a filter or check back later for new drops."
            icon={<PackageOpen size={32} />}
          />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
              {items.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
            <InfiniteSentinel
              hasMore={!!products.hasNextPage}
              loading={products.isFetchingNextPage}
              onVisible={() => products.fetchNextPage()}
            />
          </>
        )}
      </div>
    </div>
  );
}
