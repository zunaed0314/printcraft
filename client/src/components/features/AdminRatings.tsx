'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import { useState } from 'react';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { PageSpinner } from '@/components/ui/Spinner';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format';
import type { RatingRow, RatingSummary } from '@/lib/types';

export function AdminRatings() {
  const [page, setPage] = useState(1);
  const summary = useQuery({
    queryKey: ['rating-summary'],
    queryFn: async () => (await api.get<RatingSummary>('/ratings/summary')).data,
  });
  const list = useQuery({
    queryKey: ['admin-ratings', page],
    queryFn: () => api.get<RatingRow[]>('/ratings', { page, limit: 10 }),
    placeholderData: keepPreviousData,
  });

  if (list.isPending) return <PageSpinner />;
  if (list.isError) {
    return <ErrorState message="Could not load ratings." onRetry={() => list.refetch()} />;
  }
  const s = summary.data;

  return (
    <div className="space-y-6">
      {s && s.count > 0 && (
        <div className="flex flex-wrap items-center gap-8 rounded-box border border-base-300 bg-base-100 p-6">
          <div className="pr-4 sm:border-r sm:border-base-300">
            <p className="font-mono text-[11px] uppercase tracking-wider text-base-content/50">
              Average score
            </p>
            <p className="mt-1 font-display text-4xl font-bold tabular-nums">
              {s.average.toFixed(1)}
            </p>
            <p className="mt-1 font-mono text-xs text-base-content/55">
              {s.count} rating{s.count === 1 ? '' : 's'}
            </p>
          </div>
          <ul className="min-w-56 flex-1 space-y-2">
            {[5, 4, 3, 2, 1].map((n) => {
              const count = s.distribution[String(n)] ?? 0;
              const pct = s.count > 0 ? Math.round((count / s.count) * 100) : 0;
              return (
                <li key={n} className="flex items-center gap-3 text-xs">
                  <span className="inline-flex w-8 items-center gap-1 font-mono font-medium">
                    {n} <Star size={12} className="fill-warning text-warning" />
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-base-200">
                    <div
                      className="h-full rounded-full bg-warning"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-8 text-right font-mono tabular-nums text-base-content/55">
                    {count}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {list.data.data.length === 0 ? (
        <EmptyState title="No customer ratings yet" icon={<Star size={34} />} />
      ) : (
        <div className={list.isPlaceholderData ? 'opacity-60' : ''}>
          <ul className="divide-y divide-base-300 overflow-hidden rounded-box border border-base-300 bg-base-100">
            {list.data.data.map((r) => (
              <li key={r.id} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        size={14}
                        className={
                          r.score >= n ? 'fill-warning text-warning' : 'text-base-content/20'
                        }
                      />
                    ))}
                  </span>
                  <span className="font-mono text-xs text-base-content/50">
                    @{r.user?.username} · {formatDate(r.createdAt)}
                  </span>
                </div>
                {r.comment && (
                  <p className="mt-2.5 text-sm leading-relaxed text-base-content/75">{r.comment}</p>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-5">
            <Pagination meta={list.data.meta} onPage={setPage} />
          </div>
        </div>
      )}
    </div>
  );
}
