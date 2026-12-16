'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { z } from 'zod';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field } from '@/components/ui/Field';
import { Pagination } from '@/components/ui/Pagination';
import { api, errorMessage } from '@/lib/api';
import { formatDate } from '@/lib/format';
import type { Report } from '@/lib/types';

const schema = z.object({
  title: z.string().trim().min(3, 'Topic is too short').max(120),
  description: z.string().trim().min(10, 'Please describe the problem in a bit more detail').max(2000),
});
type Values = z.infer<typeof schema>;

/** Shared by customers and sellers: file a report to the admins and see its status. */
export function ReportsPanel() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  const mine = useQuery({
    queryKey: ['reports', 'mine', page],
    queryFn: () => api.get<Report[]>('/reports/mine', { page, limit: 5 }),
    placeholderData: keepPreviousData,
  });

  const submit = useMutation({
    mutationFn: (v: Values) => api.post('/reports', v),
    onSuccess: () => {
      toast.success('Report sent to the admin team');
      reset();
      setPage(1);
      qc.invalidateQueries({ queryKey: ['reports', 'mine'] });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit((v) => submit.mutate(v))}
        className="h-fit space-y-4 rounded-box border border-base-300 bg-base-100 p-6 lg:col-span-5"
        noValidate
      >
        <h2 className="font-display text-lg font-bold">Submit an issue</h2>
        <Field label="Topic" required error={errors.title?.message}>
          <input className="input w-full" placeholder="e.g. Order delivery delay" {...register('title')} />
        </Field>
        <Field label="Details" required error={errors.description?.message}>
          <textarea
            className="textarea w-full"
            rows={5}
            maxLength={2000}
            placeholder="Include order numbers or steps to reproduce…"
            {...register('description')}
          />
        </Field>
        <button className="btn btn-primary btn-sm h-10 px-5" disabled={submit.isPending}>
          {submit.isPending && <span className="loading loading-spinner loading-xs" />} Submit report
        </button>
      </form>

      <section className="lg:col-span-7">
        <h2 className="mb-3 font-display text-lg font-bold">Your tickets</h2>
        {mine.data?.data.length === 0 ? (
          <EmptyState
            title="No reports submitted"
            hint="Any issue you send will appear here with admin replies and status updates."
          />
        ) : (
          <>
            <ul className="divide-y divide-base-300 overflow-hidden rounded-box border border-base-300 bg-base-100">
              {mine.data?.data.map((r) => (
                <li key={r.id} className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display text-base font-bold text-base-content">{r.title}</h3>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px] font-medium capitalize ${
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
                  <p className="mt-2 whitespace-pre-line text-sm text-base-content/70">
                    {r.description}
                  </p>
                  {r.adminNote && (
                    <p className="mt-3 rounded-[6px] bg-base-200 px-3 py-2 text-xs text-base-content/80">
                      <strong className="font-semibold">Admin:</strong> {r.adminNote}
                    </p>
                  )}
                  <p className="mt-2.5 font-mono text-[11px] text-base-content/45">
                    {formatDate(r.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
            <div className="mt-4">
              <Pagination meta={mine.data?.meta} onPage={setPage} />
            </div>
          </>
        )}
      </section>
    </div>
  );
}
