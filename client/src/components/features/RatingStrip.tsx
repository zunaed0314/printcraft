'use client';
import { useQuery } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import { api } from '@/lib/api';
import type { RatingSummary } from '@/lib/types';

export function RatingStrip() {
  const { data } = useQuery({
    queryKey: ['rating-summary'],
    queryFn: async () => (await api.get<RatingSummary>('/ratings/summary')).data,
    staleTime: 5 * 60_000,
  });
  if (!data?.count) return null;

  return (
    <div className="inline-flex items-center gap-2 text-sm text-base-content/70">
      <div className="flex items-center gap-0.5 text-warning" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            size={14}
            className={
              data.average >= n - 0.25 ? 'fill-warning text-warning' : 'text-base-content/20'
            }
          />
        ))}
      </div>
      <strong className="font-mono text-sm font-semibold tabular-nums text-base-content">
        {data.average.toFixed(1)}
      </strong>
      <span className="text-xs text-base-content/55">
        ({data.count} verified customer rating{data.count === 1 ? '' : 's'})
      </span>
    </div>
  );
}
