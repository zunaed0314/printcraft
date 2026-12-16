'use client';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PageMeta } from '@/lib/types';

function windowPages(page: number, total: number): (number | '…')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out: (number | '…')[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1]! > 1) out.push('…');
    out.push(p);
  });
  return out;
}

export function Pagination({ meta, onPage, label }: { meta?: PageMeta; onPage: (page: number) => void; label?: string }) {
  if (!meta || meta.totalPages <= 1) {
    return meta ? <p className="text-sm text-base-content/60">{meta.total} result{meta.total === 1 ? '' : 's'}</p> : null;
  }
  return (
    <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
      <p className="text-sm text-base-content/60">
        {label ?? 'Page'} {meta.page} of {meta.totalPages} · {meta.total} total
      </p>
      <div className="join" role="navigation" aria-label="Pagination">
        <button className="btn btn-sm join-item" disabled={!meta.hasPrev} onClick={() => onPage(meta.page - 1)} aria-label="Previous page">
          <ChevronLeft size={16} />
        </button>
        {windowPages(meta.page, meta.totalPages).map((p, i) =>
          p === '…' ? (
            <button key={`gap-${i}`} className="btn btn-sm btn-disabled join-item">…</button>
          ) : (
            <button
              key={p}
              className={`btn btn-sm join-item ${p === meta.page ? 'btn-primary' : ''}`}
              aria-current={p === meta.page ? 'page' : undefined}
              onClick={() => onPage(p)}
            >
              {p}
            </button>
          ),
        )}
        <button className="btn btn-sm join-item" disabled={!meta.hasNext} onClick={() => onPage(meta.page + 1)} aria-label="Next page">
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
