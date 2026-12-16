'use client';
import { Modal } from '@/components/ui/Modal';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDateTime, formatMoney } from '@/lib/format';
import type { Order } from '@/lib/types';
import { ShirtStage } from './designer/ShirtStage';

export function OrderDetailModal({ order, onClose }: { order: Order | null; onClose: () => void }) {
  return (
    <Modal open={!!order} onClose={onClose} title={order ? `Order ${order.orderNumber}` : 'Order'} wide>
      {order && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-5 text-sm">
            <div className="flex items-center gap-2">
              <StatusBadge status={order.status} />
              <span className="rounded border border-base-300 bg-base-200 px-2 py-0.5 font-mono text-[11px] text-base-content/75">
                {order.kind === 'custom' ? 'Custom Studio' : 'Verified Shop'}
              </span>
            </div>

            <div>
              <h4 className="mb-2 font-mono text-[11px] uppercase tracking-wider text-base-content/50">
                Line items
              </h4>
              <ul className="divide-y divide-base-300 rounded-[6px] border border-base-300">
                {order.items.map((item, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 px-3 py-2.5">
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-base-content">
                        {item.name}
                      </span>
                      <span className="font-mono text-[11px] text-base-content/55">
                        Size {item.size}
                        {item.color ? ` · ${item.color}` : ''} · {item.quantity} ×{' '}
                        {formatMoney(item.unitPrice)}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-sm font-semibold tabular-nums">
                      {formatMoney(item.unitPrice * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-2.5 text-right font-mono text-base font-bold tabular-nums">
                Total {formatMoney(order.totalPrice)}{' '}
                <span className="font-sans text-xs font-normal text-base-content/50">
                  (cash on delivery)
                </span>
              </p>
            </div>

            <div className="border-t border-base-300 pt-4">
              <h4 className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-base-content/50">
                Delivery address
              </h4>
              <p className="text-base-content">
                {order.shipping.address}, {order.shipping.area}
              </p>
              <p className="mt-0.5 font-mono text-xs text-base-content/60">
                {order.shipping.phone}
                {order.customer ? ` · @${order.customer.username}` : ''}
              </p>
              {order.note && (
                <p className="mt-2 rounded-[6px] bg-base-200 px-3 py-2 text-xs italic text-base-content/75">
                  “{order.note}”
                </p>
              )}
            </div>

            {order.cancelReason && (
              <p className="rounded-[6px] border border-error/25 bg-error/6 px-3 py-2 text-xs font-medium text-error">
                Cancelled: {order.cancelReason}
              </p>
            )}

            <div className="border-t border-base-300 pt-4">
              <h4 className="mb-2 font-mono text-[11px] uppercase tracking-wider text-base-content/50">
                Status timeline
              </h4>
              <ol className="space-y-2 border-l border-base-300 pl-3.5 text-xs">
                {order.statusHistory.map((h, i) => (
                  <li key={i}>
                    <span className="font-semibold capitalize text-base-content">{h.status}</span>{' '}
                    <span className="font-mono text-base-content/50">· {formatDateTime(h.at)}</span>
                    {h.note ? <span className="text-base-content/65"> — {h.note}</span> : null}
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {order.designSnapshot ? (
            <div>
              <h4 className="mb-2 font-mono text-[11px] uppercase tracking-wider text-base-content/50">
                Print snapshot
              </h4>
              <div className="rounded-box border border-base-300 bg-[#ECE8DF] p-4">
                <ShirtStage
                  color={order.designSnapshot.color}
                  layers={order.designSnapshot.layers.map((l, i) => ({ ...l, id: String(i) }))}
                />
              </div>
            </div>
          ) : (
            order.items[0]?.image && (
              <div>
                <h4 className="mb-2 font-mono text-[11px] uppercase tracking-wider text-base-content/50">
                  Garment preview
                </h4>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={order.items[0].image}
                  alt=""
                  loading="lazy"
                  className="w-full rounded-box border border-base-300 bg-[#ECE8DF] object-cover"
                />
              </div>
            )
          )}
        </div>
      )}
    </Modal>
  );
}
