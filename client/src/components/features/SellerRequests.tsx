'use client';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, UserCheck } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { PageSpinner } from '@/components/ui/Spinner';
import { api, errorMessage } from '@/lib/api';
import { formatDate } from '@/lib/format';
import type { SellerRequest, SellerStatus } from '@/lib/types';

export function SellerRequests() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<SellerStatus>('pending');
  const [page, setPage] = useState(1);
  const [reject, setReject] = useState<SellerRequest | null>(null);

  const list = useQuery({
    queryKey: ['seller-requests', status, page],
    queryFn: () => api.get<SellerRequest[]>('/admin/seller-requests', { status, page, limit: 6 }),
    placeholderData: keepPreviousData,
  });

  const review = useMutation({
    mutationFn: (v: { id: string; action: 'approve' | 'reject'; reason?: string }) =>
      api.patch(`/admin/seller-requests/${v.id}`, { action: v.action, reason: v.reason }),
    onSuccess: (_d, v) => {
      toast.success(v.action === 'approve' ? 'Seller approved' : 'Application rejected');
      setReject(null);
      qc.invalidateQueries({ queryKey: ['seller-requests'] });
      qc.invalidateQueries({ queryKey: ['stats'] });
      qc.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err) => {
      toast.error(errorMessage(err));
      qc.invalidateQueries({ queryKey: ['seller-requests'] });
    },
  });

  return (
    <div>
      <div
        role="tablist"
        className="mb-6 inline-grid grid-cols-3 gap-1 rounded-[6px] border border-base-300 bg-base-100 p-1"
      >
        {(['pending', 'approved', 'rejected'] as const).map((s) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={status === s}
            className={`rounded-[4px] px-4 py-1.5 text-xs font-semibold capitalize transition ${
              status === s
                ? 'bg-neutral text-neutral-content'
                : 'text-base-content/65 hover:text-base-content'
            }`}
            onClick={() => {
              setStatus(s);
              setPage(1);
            }}
          >
            {s}
          </button>
        ))}
      </div>

      {list.isPending ? (
        <PageSpinner />
      ) : list.isError ? (
        <ErrorState message="Could not load applications." onRetry={() => list.refetch()} />
      ) : list.data.data.length === 0 ? (
        <EmptyState title={`No ${status} applications`} icon={<UserCheck size={34} />} />
      ) : (
        <div className={list.isPlaceholderData ? 'opacity-60' : ''}>
          <div className="grid gap-4 md:grid-cols-2">
            {list.data.data.map((r) => (
              <article
                key={r.id}
                className="flex flex-col justify-between rounded-box border border-base-300 bg-base-100 p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 border-b border-base-300 pb-3.5">
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-lg font-bold">
                        {r.seller.companyName}
                      </h3>
                      <p className="truncate text-xs text-base-content/60">
                        @{r.username} · {r.email}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-base-content/50">
                      {formatDate(r.createdAt)}
                    </span>
                  </div>

                  <dl className="mt-3.5 space-y-1.5 text-sm">
                    <div className="flex gap-3">
                      <dt className="w-16 shrink-0 font-mono text-[11px] uppercase tracking-wider text-base-content/50">
                        Phone
                      </dt>
                      <dd className="font-mono text-xs">{r.phone}</dd>
                    </div>
                    <div className="flex gap-3">
                      <dt className="w-16 shrink-0 font-mono text-[11px] uppercase tracking-wider text-base-content/50">
                        Area
                      </dt>
                      <dd className="text-xs">{r.area}</dd>
                    </div>
                    <div className="flex gap-3">
                      <dt className="w-16 shrink-0 font-mono text-[11px] uppercase tracking-wider text-base-content/50">
                        Address
                      </dt>
                      <dd className="text-xs text-base-content/80">{r.address}</dd>
                    </div>
                  </dl>

                  {r.seller.rejectionReason && (
                    <p className="mt-3.5 rounded-[6px] border border-error/20 bg-error/6 px-3 py-2 text-xs font-medium text-error">
                      Rejected: {r.seller.rejectionReason}
                    </p>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-base-300 pt-3.5">
                  {r.seller.document ? (
                    <a
                      href={r.seller.document.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline btn-xs h-8"
                    >
                      <ExternalLink size={13} /> View trade licence
                    </a>
                  ) : (
                    <span />
                  )}

                  {status === 'pending' && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className="btn btn-outline btn-error btn-xs h-8 px-3"
                        disabled={review.isPending}
                        onClick={() => setReject(r)}
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-xs h-8 px-3.5"
                        disabled={review.isPending}
                        onClick={() => review.mutate({ id: r.id, action: 'approve' })}
                      >
                        Approve shop
                      </button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
          <div className="mt-5">
            <Pagination meta={list.data.meta} onPage={setPage} />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!reject}
        title={`Reject ${reject?.seller.companyName}?`}
        message="The applicant will see your reason when they attempt to sign in."
        confirmLabel="Reject application"
        danger
        reasonLabel="Rejection reason"
        busy={review.isPending}
        onCancel={() => setReject(null)}
        onConfirm={(reason) => reject && review.mutate({ id: reject.id, action: 'reject', reason })}
      />
    </div>
  );
}
