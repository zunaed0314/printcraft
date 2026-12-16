'use client';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, CheckCircle2, Search, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { PageSpinner } from '@/components/ui/Spinner';
import { useDebounced } from '@/hooks/useDebounced';
import { api, errorMessage } from '@/lib/api';
import { formatDate } from '@/lib/format';
import type { AdminUserRow } from '@/lib/types';

export function AdminUsers() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [role, setRole] = useState('');
  const [active, setActive] = useState('');
  const [search, setSearch] = useState('');
  const debounced = useDebounced(search);
  const [toDelete, setToDelete] = useState<AdminUserRow | null>(null);

  const query = {
    page,
    limit: 10,
    role: role || undefined,
    isActive: active || undefined,
    search: debounced || undefined,
  };
  const users = useQuery({
    queryKey: ['admin-users', query],
    queryFn: () => api.get<AdminUserRow[]>('/admin/users', query),
    placeholderData: keepPreviousData,
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin-users'] });
    qc.invalidateQueries({ queryKey: ['stats'] });
  };

  const setStatus = useMutation({
    mutationFn: (u: AdminUserRow) =>
      api.patch(`/admin/users/${u.id}/status`, { isActive: !u.isActive }),
    onSuccess: (_d, u) => {
      toast.success(u.isActive ? 'Account disabled' : 'Account enabled');
      refresh();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const del = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/users/${id}`),
    onSuccess: () => {
      toast.success('User deleted');
      setToDelete(null);
      refresh();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const reset = (fn: () => void) => {
    fn();
    setPage(1);
  };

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
            placeholder="Search name, email, shop…"
            value={search}
            onChange={(e) => reset(() => setSearch(e.target.value))}
            aria-label="Search users"
          />
        </div>
        <select
          className="select select-sm h-10 w-full text-sm sm:w-40"
          value={role}
          onChange={(e) => reset(() => setRole(e.target.value))}
          aria-label="Role"
        >
          <option value="">All roles</option>
          <option value="customer">Customers</option>
          <option value="seller">Sellers</option>
          <option value="admin">Admins</option>
        </select>
        <select
          className="select select-sm h-10 w-full text-sm sm:w-40"
          value={active}
          onChange={(e) => reset(() => setActive(e.target.value))}
          aria-label="Status"
        >
          <option value="">Any status</option>
          <option value="true">Active</option>
          <option value="false">Disabled</option>
        </select>
      </div>

      {users.isPending ? (
        <PageSpinner />
      ) : users.isError ? (
        <ErrorState message="Could not load users." onRetry={() => users.refetch()} />
      ) : users.data.data.length === 0 ? (
        <EmptyState title="No users match" icon={<Users size={34} />} />
      ) : (
        <div className={users.isPlaceholderData ? 'opacity-60' : ''}>
          <div className="overflow-x-auto rounded-box border border-base-300 bg-base-100">
            <table className="table">
              <thead>
                <tr>
                  <th>Account</th>
                  <th>Role</th>
                  <th>Division</th>
                  <th>Joined</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {users.data.data.map((u) => (
                  <tr key={u.id} className="hover:bg-base-200/40">
                    <td>
                      <p className="font-medium text-base-content">
                        {u.seller?.companyName ?? u.name ?? u.username}
                      </p>
                      <p className="text-xs text-base-content/50">
                        @{u.username} · {u.email}
                      </p>
                    </td>
                    <td>
                      <span className="rounded border border-base-300 bg-base-200 px-2 py-0.5 font-mono text-[11px] capitalize text-base-content/75">
                        {u.role}
                      </span>
                    </td>
                    <td className="text-sm text-base-content/75">{u.area ?? '—'}</td>
                    <td className="font-mono text-xs text-base-content/60">
                      {formatDate(u.createdAt)}
                    </td>
                    <td>
                      {u.isActive ? (
                        <span className="inline-flex items-center gap-1.5 rounded border border-success/25 bg-success/8 px-2 py-0.5 font-mono text-[11px] font-medium text-success">
                          <span className="size-1.5 rounded-full bg-success" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded border border-error/25 bg-error/8 px-2 py-0.5 font-mono text-[11px] font-medium text-error">
                          <span className="size-1.5 rounded-full bg-error" /> Disabled
                        </span>
                      )}
                    </td>
                    <td>
                      {u.role !== 'admin' && (
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            disabled={setStatus.isPending}
                            onClick={() => setStatus.mutate(u)}
                            title={u.isActive ? 'Disable account' : 'Enable account'}
                          >
                            {u.isActive ? (
                              <>
                                <Ban size={13} /> Disable
                              </>
                            ) : (
                              <>
                                <CheckCircle2 size={13} /> Enable
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs text-error"
                            onClick={() => setToDelete(u)}
                            aria-label={`Delete ${u.username}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4">
            <Pagination meta={users.data.meta} onPage={setPage} />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title={`Delete ${toDelete?.seller?.companyName ?? toDelete?.username}?`}
        message="This permanently removes the account, its sessions, and owned catalog/draft data. Completed orders are kept for bookkeeping."
        confirmLabel="Delete permanently"
        danger
        busy={del.isPending}
        onCancel={() => setToDelete(null)}
        onConfirm={() => toDelete && del.mutate(toDelete.id)}
      />
    </div>
  );
}
