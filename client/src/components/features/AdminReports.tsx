'use client';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Flag } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { PageSpinner } from '@/components/ui/Spinner';
import { api, errorMessage } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import type { Report } from '@/lib/types';

export function AdminReports() {
  const qc = useQueryClient();
  const [status, setStatus] = useState('open');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [active, setActive] = useState<Report | null>(null);
  const [note, setNote] = useState('');

  const list = useQuery({
    queryKey: ['admin-reports', status, role, page],
    queryFn: () =>
      api.get<Report[]>('/reports', {
        status: status || undefined,
        authorRole: role || undefined,
        page,
        limit: 8,
      }),
    placeholderData: keepPreviousData,
  });

  const update = useMutation({
    mutationFn: (v: { id: string; status: 'open' | 'resolved'; adminNote?: string }) =>
      api.patch(`/reports/${v.id}`, { status: v.status, adminNote: v.adminNote }),
    onSuccess: () => {
      toast.success('Report updated');
      setActive(null);
      qc.invalidateQueries({ queryKey: ['admin-reports'] });
      qc.invalidateQueries({ queryKey: ['stats'] });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const open = (r: Report) => {
    setActive(r);
    setNote(r.adminNote ?? '');
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap gap-2.5">
        <select
          className="select select-sm h-10 w-full text-sm sm:w-40"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          aria-label="Status"
        >
          <option value="open">Open</option>
          <option value="resolved">Resolved</option>
          <option value="">All statuses</option>
        </select>
        <select
          className="select select-sm h-10 w-full text-sm sm:w-44"
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(1);
          }}
          aria-label="From"
        >
          <option value="">Customers &amp; sellers</option>
          <option value="customer">Customers only</option>
          <option value="seller">Sellers only</option>
        </select>
      </div>

      {list.isPending ? (
        <PageSpinner />
      ) : list.isError ? (
        <ErrorState message="Could not load reports." onRetry={() => list.refetch()} />
      ) : list.data.data.length === 0 ? (
        <EmptyState
          title="No reports in this view"
          hint="Issue tickets matching your filters will show up here."
          icon={<Flag size={34} />}
        />
      ) : (
        <div className={list.isPlaceholderData ? 'opacity-60' : ''}>
          <ul className="divide-y divide-base-300 overflow-hidden rounded-box border border-base-300 bg-base-100">
            {list.data.data.map((r) => (
              <li key={r.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-base-content">
                      {r.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-base-content/55">
                      {r.author?.seller?.companyName ?? r.author?.username} ·{' '}
                      <span className="capitalize">{r.authorRole}</span> ·{' '}
                      <span className="font-mono">{formatDateTime(r.createdAt)}</span>
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px] font-medium capitalize ${
                      r.status === 'resolved'
                        ? 'border-success/25 bg-success/8 text-success'
                        : 'border-warning/25 bg-warning/8 text-[#8D550B]'
                    }`}
                  >
                    <span
                      className={`size-1.5 rounded-full ${
                        r.status === 'resolved' ? 'bg-success' : 'bg-warning'
                      }`}
                    />
                    {r.status}
                  </span>
                </div>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-base-content/75">
                  {r.description}
                </p>
                {r.adminNote && (
                  <p className="mt-3 rounded-[6px] bg-base-200 px-3 py-2 text-xs text-base-content/80">
                    <strong className="font-semibold">Admin reply:</strong> {r.adminNote}
                  </p>
                )}
                <button
                  type="button"
                  className="btn btn-outline btn-xs mt-3.5 h-8 px-3"
                  onClick={() => open(r)}
                >
                  {r.status === 'open' ? 'Respond & resolve' : 'Edit reply'}
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-5">
            <Pagination meta={list.data.meta} onPage={setPage} />
          </div>
        </div>
      )}

      <Modal
        open={!!active}
        onClose={() => setActive(null)}
        title={active?.title ?? ''}
        footer={
          <>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActive(null)}>
              Close
            </button>
            {active?.status === 'resolved' && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={update.isPending}
                onClick={() =>
                  update.mutate({ id: active.id, status: 'open', adminNote: note || undefined })
                }
              >
                Re-open
              </button>
            )}
            <button
              type="button"
              className="btn btn-primary btn-sm px-4"
              disabled={update.isPending}
              onClick={() =>
                active &&
                update.mutate({ id: active.id, status: 'resolved', adminNote: note || undefined })
              }
            >
              {update.isPending && <span className="loading loading-spinner loading-xs" />}
              Mark resolved
            </button>
          </>
        }
      >
        <p className="mb-4 whitespace-pre-line rounded-[6px] bg-base-200 p-3.5 text-sm text-base-content/80">
          {active?.description}
        </p>
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-medium text-base-content/85">
            Note to the author (optional)
          </span>
          <textarea
            className="textarea w-full"
            rows={3}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
      </Modal>
    </div>
  );
}
