import type { OrderStatus } from '@/lib/types';

const STATUS_STYLE: Record<OrderStatus, { dot: string; wrap: string }> = {
  pending: {
    dot: 'bg-[#B77213]',
    wrap: 'border-[#B77213]/25 bg-[#B77213]/8 text-[#8D550B]',
  },
  confirmed: {
    dot: 'bg-[#295A82]',
    wrap: 'border-[#295A82]/25 bg-[#295A82]/8 text-[#1F4768]',
  },
  delivered: {
    dot: 'bg-[#1F6E4A]',
    wrap: 'border-[#1F6E4A]/25 bg-[#1F6E4A]/8 text-[#175539]',
  },
  cancelled: {
    dot: 'bg-[#B92C2C]',
    wrap: 'border-[#B92C2C]/25 bg-[#B92C2C]/8 text-[#922020]',
  },
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const style = STATUS_STYLE[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px] font-medium capitalize ${style.wrap}`}
    >
      <span className={`size-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {status}
    </span>
  );
}
