'use client';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Palette, Pencil, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { PageSpinner } from '@/components/ui/Spinner';
import { api, errorMessage } from '@/lib/api';
import { formatDate, formatMoney } from '@/lib/format';
import type { Design } from '@/lib/types';
import { ShirtStage } from './designer/ShirtStage';

export function MyDesigns() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState<Design | null>(null);

  const designs = useQuery({
    queryKey: ['designs', page],
    queryFn: () => api.get<Design[]>('/designs', { page, limit: 8 }),
    placeholderData: keepPreviousData,
  });

  const del = useMutation({
    mutationFn: (id: string) => api.delete(`/designs/${id}`),
    onSuccess: () => {
      toast.success('Design deleted');
      setToDelete(null);
      qc.invalidateQueries({ queryKey: ['designs'] });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  if (designs.isPending) return <PageSpinner />;
  if (designs.isError) {
    return <ErrorState message="Could not load your designs." onRetry={() => designs.refetch()} />;
  }
  if (designs.data.data.length === 0) {
    return (
      <EmptyState
        title="No saved designs yet"
        hint="Draft custom T-shirts in the Design Studio and save them here to edit or reorder anytime."
        icon={<Palette size={34} />}
        action={
          <Link href="/design" className="btn btn-primary btn-sm px-4">
            Open Design Studio
          </Link>
        }
      />
    );
  }

  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {designs.data.data.map((d) => (
          <article
            key={d.id}
            className="overflow-hidden rounded-box border border-base-300 bg-base-100"
          >
            <div className="border-b border-base-300 bg-[#ECE8DF] p-3">
              <ShirtStage
                color={d.color}
                layers={d.layers.map((l, i) => ({ ...l, id: String(i) }))}
              />
            </div>
            <div className="p-4">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-mono text-xs font-semibold text-base-content">
                  Size {d.size} · {d.layers.length} graphic{d.layers.length === 1 ? '' : 's'}
                </p>
                <p className="font-mono text-sm font-bold tabular-nums text-primary">
                  {formatMoney(d.unitPrice)}
                </p>
              </div>
              <p className="mt-1 text-xs text-base-content/50">Saved {formatDate(d.createdAt)}</p>
              <div className="mt-3.5 flex gap-2">
                <Link href={`/design?edit=${d.id}`} className="btn btn-neutral btn-xs h-8 flex-1">
                  <Pencil size={13} /> Edit / order
                </Link>
                <button
                  type="button"
                  className="btn btn-outline btn-xs h-8 px-2.5 text-error hover:border-error hover:bg-error/8"
                  onClick={() => setToDelete(d)}
                  aria-label="Delete design"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="mt-6">
        <Pagination meta={designs.data.meta} onPage={setPage} />
      </div>

      <ConfirmDialog
        open={!!toDelete}
        title="Delete this saved design?"
        message="Orders you already placed using this design keep their own print snapshot and will not be affected."
        confirmLabel="Delete design"
        danger
        busy={del.isPending}
        onCancel={() => setToDelete(null)}
        onConfirm={() => toDelete && del.mutate(toDelete.id)}
      />
    </>
  );
}
