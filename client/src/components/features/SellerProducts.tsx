'use client';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Package, Pencil, Search, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { PageSpinner } from '@/components/ui/Spinner';
import { useDebounced } from '@/hooks/useDebounced';
import { api, errorMessage } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import type { Product } from '@/lib/types';

export function SellerProducts() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [active, setActive] = useState('');
  const debounced = useDebounced(search);
  const [toDelete, setToDelete] = useState<Product | null>(null);

  const query = { page, limit: 10, search: debounced || undefined, isActive: active || undefined };
  const products = useQuery({
    queryKey: ['seller-products', query],
    queryFn: () => api.get<Product[]>('/products/mine', query),
    placeholderData: keepPreviousData,
  });

  const toggle = useMutation({
    mutationFn: (p: Product) => api.patch(`/products/${p.id}`, { isActive: !p.isActive }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['seller-products'] }),
    onError: (err) => toast.error(errorMessage(err)),
  });

  const del = useMutation({
    mutationFn: (id: string) => api.delete(`/products/${id}`),
    onSuccess: () => {
      toast.success('Product deleted');
      setToDelete(null);
      qc.invalidateQueries({ queryKey: ['seller-products'] });
      qc.invalidateQueries({ queryKey: ['stats'] });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  return (
    <div>
      <div className="mb-5 flex flex-wrap gap-2.5">
        <div className="relative w-full sm:w-64">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base-content/45"
          />
          <input
            className="input input-sm h-10 w-full pl-9 text-sm"
            placeholder="Search your products…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            aria-label="Search products"
          />
        </div>
        <select
          className="select select-sm h-10 w-full text-sm sm:w-40"
          value={active}
          onChange={(e) => {
            setActive(e.target.value);
            setPage(1);
          }}
          aria-label="Visibility"
        >
          <option value="">All visibility</option>
          <option value="true">Visible</option>
          <option value="false">Hidden</option>
        </select>
      </div>

      {products.isPending ? (
        <PageSpinner />
      ) : products.isError ? (
        <ErrorState message="Could not load products." onRetry={() => products.refetch()} />
      ) : products.data.data.length === 0 ? (
        <EmptyState
          title="No products listed"
          hint="Add your first printed T-shirt to open your storefront catalog."
          icon={<Package size={34} />}
          action={
            <Link href="/seller/products/new" className="btn btn-primary btn-sm px-4">
              Add product
            </Link>
          }
        />
      ) : (
        <div className={products.isPlaceholderData ? 'opacity-60' : ''}>
          <div className="overflow-x-auto rounded-box border border-base-300 bg-base-100">
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th className="text-right">Price</th>
                  <th>Sizes</th>
                  <th>Visible</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {products.data.data.map((p) => (
                  <tr key={p.id} className="hover:bg-base-200/40">
                    <td>
                      <div className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.image.url}
                          alt=""
                          loading="lazy"
                          className="size-12 shrink-0 rounded-[6px] border border-base-300 bg-[#ECE8DF] object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-base-content">{p.name}</p>
                          <p className="truncate text-xs capitalize text-base-content/50">
                            {p.colors.join(', ')}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="text-right font-mono text-sm font-semibold tabular-nums">
                      {formatMoney(p.price)}
                    </td>
                    <td className="font-mono text-xs text-base-content/70">
                      {p.sizes.join(' · ')}
                    </td>
                    <td>
                      <input
                        type="checkbox"
                        className="toggle toggle-success toggle-sm"
                        checked={p.isActive}
                        onChange={() => toggle.mutate(p)}
                        aria-label={`Visible: ${p.name}`}
                      />
                    </td>
                    <td>
                      <div className="flex justify-end gap-1">
                        <Link
                          href={`/seller/products/${p.id}/edit`}
                          className="btn btn-ghost btn-xs"
                          aria-label={`Edit ${p.name}`}
                        >
                          <Pencil size={14} />
                        </Link>
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs text-error"
                          onClick={() => setToDelete(p)}
                          aria-label={`Delete ${p.name}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4">
            <Pagination meta={products.data.meta} onPage={setPage} />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title={`Delete “${toDelete?.name}”?`}
        message="It will be removed from every customer's bag. Existing orders keep their own snapshot of the details."
        confirmLabel="Delete product"
        danger
        busy={del.isPending}
        onCancel={() => setToDelete(null)}
        onConfirm={() => toDelete && del.mutate(toDelete.id)}
      />
    </div>
  );
}
