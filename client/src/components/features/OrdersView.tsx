'use client';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardList, Eye, Search } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { PageSpinner } from '@/components/ui/Spinner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useDebounced } from '@/hooks/useDebounced';
import { api, errorMessage } from '@/lib/api';
import { formatDate, formatMoney } from '@/lib/format';
import type { Order, OrderKind, OrderStatus, Role } from '@/lib/types';
import { OrderDetailModal } from './OrderDetailModal';

const PAGE_SIZE = 10;
type Action = { order: Order; status: 'confirmed' | 'delivered' | 'cancelled' };

interface OrdersViewProps {
  role: Role;
  /** Lock the list to one kind (e.g. the admin "custom orders" screen). */
  kind?: OrderKind;
}

export function OrdersView({ role, kind }: OrdersViewProps) {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<'' | OrderStatus>('');
  const [kindFilter, setKindFilter] = useState<'' | OrderKind>('');
  const [search, setSearch] = useState('');
  const debounced = useDebounced(search);
  const [viewing, setViewing] = useState<Order | null>(null);
  const [action, setAction] = useState<Action | null>(null);

  const effectiveKind = kind ?? (kindFilter || undefined);
  const filters = {
    page,
    limit: PAGE_SIZE,
    status: status || undefined,
    kind: effectiveKind,
    search: debounced || undefined,
  };

  const orders = useQuery({
    queryKey: ['orders', role, filters],
    queryFn: () => api.get<Order[]>('/orders', filters),
    placeholderData: keepPreviousData,
  });

  const change = useMutation({
    mutationFn: ({
      order,
      status,
      reason,
    }: {
      order: Order;
      status: Action['status'];
      reason?: string;
    }) => api.patch<Order>(`/orders/${order.id}/status`, { status, reason }),
    onSuccess: () => {
      toast.success('Order updated');
      setAction(null);
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['stats'] });
    },
    onError: (err) => {
      toast.error(errorMessage(err));
      setAction(null);
      qc.invalidateQueries({ queryKey: ['orders'] });
    },
  });

  const rows = orders.data?.data ?? [];
  const meta = orders.data?.meta;
  const canHandle = role === 'seller' || role === 'admin';

  const actionButtons = (o: Order) => {
    const btn = (label: string, s: Action['status'], cls = 'btn-outline') => (
      <button
        key={s}
        type="button"
        className={`btn btn-xs ${cls}`}
        onClick={() => setAction({ order: o, status: s })}
      >
        {label}
      </button>
    );
    if (role === 'customer') {
      return o.status === 'pending' ? [btn('Cancel', 'cancelled', 'btn-outline btn-error')] : [];
    }
    if (!canHandle) return [];
    if (o.status === 'pending') {
      return [
        btn('Confirm', 'confirmed', 'btn-primary'),
        btn('Cancel', 'cancelled', 'btn-outline btn-error'),
      ];
    }
    if (o.status === 'confirmed') {
      return [
        btn('Delivered', 'delivered', 'btn-success'),
        btn('Cancel', 'cancelled', 'btn-outline btn-error'),
      ];
    }
    return [];
  };

  const actionCopy: Record<Action['status'], { title: string; confirm: string; danger?: boolean }> = {
    confirmed: { title: 'Confirm this order?', confirm: 'Confirm order' },
    delivered: { title: 'Mark as delivered?', confirm: 'Mark delivered' },
    cancelled: { title: 'Cancel this order?', confirm: 'Cancel order', danger: true },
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
            placeholder="Search order # or item…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            aria-label="Search orders"
          />
        </div>
        <select
          className="select select-sm h-10 w-full text-sm sm:w-44"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as '' | OrderStatus);
            setPage(1);
          }}
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          {['pending', 'confirmed', 'delivered', 'cancelled'].map((s) => (
            <option key={s} value={s} className="capitalize">
              {s}
            </option>
          ))}
        </select>
        {role === 'admin' && !kind && (
          <select
            className="select select-sm h-10 w-full text-sm sm:w-44"
            value={kindFilter}
            onChange={(e) => {
              setKindFilter(e.target.value as '' | OrderKind);
              setPage(1);
            }}
            aria-label="Filter by type"
          >
            <option value="">All types</option>
            <option value="shop">Shop orders</option>
            <option value="custom">Custom designs</option>
          </select>
        )}
      </div>

      {orders.isPending ? (
        <PageSpinner />
      ) : orders.isError ? (
        <ErrorState message="Could not load orders." onRetry={() => orders.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No orders found"
          hint="Orders matching your filters will appear here."
          icon={<ClipboardList size={34} />}
        />
      ) : (
        <div className={orders.isPlaceholderData ? 'opacity-60 transition' : 'transition'}>
          <div className="overflow-x-auto rounded-box border border-base-300 bg-base-100">
            <table className="table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Items</th>
                  {role !== 'customer' && <th>Customer</th>}
                  {role !== 'seller' && <th>Source</th>}
                  <th className="text-right">Total</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((o) => (
                  <tr key={o.id} className="hover:bg-base-200/40">
                    <td>
                      <p className="font-mono text-xs font-semibold text-base-content">
                        {o.orderNumber}
                      </p>
                      <p className="mt-0.5 text-xs text-base-content/50">
                        {formatDate(o.createdAt)}
                      </p>
                    </td>
                    <td className="max-w-52">
                      <p className="truncate font-medium text-base-content">
                        {o.items[0]?.name}
                        {o.items.length > 1 ? ` +${o.items.length - 1} more` : ''}
                      </p>
                      <p className="font-mono text-[11px] text-base-content/50">
                        {o.items.reduce((n, i) => n + i.quantity, 0)} pcs
                      </p>
                    </td>
                    {role !== 'customer' && (
                      <td className="text-sm text-base-content/80">{o.customer?.username ?? '—'}</td>
                    )}
                    {role !== 'seller' && (
                      <td>
                        {o.kind === 'custom' ? (
                          <span className="rounded border border-base-300 bg-base-200 px-2 py-0.5 font-mono text-[11px] text-base-content/75">
                            Studio
                          </span>
                        ) : (
                          <span className="text-sm text-base-content/80">
                            {o.seller?.seller?.companyName ?? '—'}
                          </span>
                        )}
                      </td>
                    )}
                    <td className="text-right font-mono text-sm font-semibold tabular-nums">
                      {formatMoney(o.totalPrice)}
                    </td>
                    <td>
                      <StatusBadge status={o.status} />
                    </td>
                    <td>
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs"
                          onClick={() => setViewing(o)}
                          aria-label={`View order ${o.orderNumber}`}
                        >
                          <Eye size={14} />
                        </button>
                        {actionButtons(o)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4">
            <Pagination meta={meta} onPage={setPage} />
          </div>
        </div>
      )}

      <OrderDetailModal order={viewing} onClose={() => setViewing(null)} />

      <ConfirmDialog
        open={!!action}
        title={action ? actionCopy[action.status].title : ''}
        message={
          action ? `Order ${action.order.orderNumber} · ${formatMoney(action.order.totalPrice)}` : ''
        }
        confirmLabel={action ? actionCopy[action.status].confirm : 'Confirm'}
        danger={action ? actionCopy[action.status].danger : false}
        reasonLabel={
          action?.status === 'cancelled' && canHandle
            ? 'Reason (shown to the customer)'
            : undefined
        }
        busy={change.isPending}
        onCancel={() => setAction(null)}
        onConfirm={(reason) =>
          action && change.mutate({ order: action.order, status: action.status, reason })
        }
      />
    </div>
  );
}
