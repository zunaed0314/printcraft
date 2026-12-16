'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ShoppingBag, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { z } from 'zod';
import { RequireRole } from '@/components/layout/RequireRole';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { Field } from '@/components/ui/Field';
import { PageSpinner } from '@/components/ui/Spinner';
import { useAuth } from '@/hooks/useAuth';
import { CART_KEY, useCart, useCartMutations } from '@/hooks/useCart';
import { api, errorMessage } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import type { Cart, Order } from '@/lib/types';
import { AREAS, addressField, areaField, phoneField } from '@/lib/validation';

const schema = z.object({
  phone: phoneField,
  address: addressField,
  area: areaField,
  note: z.string().trim().max(300).optional(),
});
type Values = z.infer<typeof schema>;

function CartContent() {
  const { user } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const cart = useCart();
  const { setQuantity, remove } = useCartMutations();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (user) {
      reset({
        phone: user.phone ?? '',
        address: user.address ?? '',
        area: (user.area as Values['area']) ?? undefined,
        note: '',
      });
    }
  }, [user, reset]);

  const unavailable = cart.data?.items.some((i) => !i.available);

  const placeOrder = async (v: Values) => {
    try {
      const { data: orders } = await api.post<Order[]>('/orders/checkout', {
        shipping: { phone: v.phone, address: v.address, area: v.area },
        note: v.note || undefined,
      });
      qc.setQueryData<Cart>(CART_KEY, { items: [], subtotal: 0, count: 0 });
      qc.invalidateQueries({ queryKey: ['orders'] });
      toast.success(orders.length > 1 ? `${orders.length} orders placed!` : 'Order placed!');
      router.push('/customer/orders');
    } catch (err) {
      toast.error(errorMessage(err));
      qc.invalidateQueries({ queryKey: CART_KEY });
    }
  };

  if (cart.isPending) return <PageSpinner />;
  if (cart.isError) return <ErrorState message="Could not load your bag." onRetry={() => cart.refetch()} />;

  if (cart.data.items.length === 0) {
    return (
      <EmptyState
        title="Your shopping bag is empty"
        hint="Pick a printed tee from a verified local shop, or build a custom shirt in the studio."
        icon={<ShoppingBag size={36} />}
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Link href="/shops" className="btn btn-neutral btn-sm">
              Browse shops
            </Link>
            <Link href="/design" className="btn btn-outline btn-sm">
              Open Design Studio
            </Link>
          </div>
        }
      />
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Left: Itemized Bag */}
      <section className="lg:col-span-7">
        <div className="overflow-hidden rounded-box border border-base-300 bg-base-100">
          <div className="flex items-center justify-between border-b border-base-300 bg-[#FAF8F4] px-5 py-3">
            <span className="font-mono text-[11px] uppercase tracking-wider text-base-content/55">
              Items in bag
            </span>
            <span className="font-mono text-xs tabular-nums text-base-content/65">
              {cart.data.count} piece{cart.data.count === 1 ? '' : 's'}
            </span>
          </div>

          <ul className="divide-y divide-base-300">
            {cart.data.items.map((item) => (
              <li
                key={item.id}
                className={`flex gap-4 p-5 ${item.available ? '' : 'bg-error/4 opacity-80'}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {item.image ? (
                  <img
                    src={item.image}
                    alt=""
                    loading="lazy"
                    className="size-20 shrink-0 rounded-[6px] border border-base-300 bg-[#ECE8DF] object-cover"
                  />
                ) : (
                  <div className="size-20 shrink-0 rounded-[6px] border border-base-300 bg-base-200" />
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-display text-base font-semibold text-base-content">
                        {item.name}
                      </p>
                      <p className="mt-0.5 text-xs text-base-content/60">
                        {item.shop ?? 'PrintCraft Shop'} · Size{' '}
                        <span className="font-mono font-medium">{item.size}</span>
                        {item.color ? ` · ${item.color}` : ''}
                      </p>
                    </div>
                    <p className="shrink-0 font-mono text-sm font-semibold tabular-nums text-base-content">
                      {formatMoney(item.lineTotal)}
                    </p>
                  </div>

                  {!item.available && (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-error">
                      <AlertCircle size={13} /> No longer available — remove to proceed
                    </p>
                  )}

                  <div className="mt-3 flex items-center gap-3">
                    <select
                      className="select select-xs h-8 w-20 font-mono text-xs"
                      value={item.quantity}
                      disabled={!item.available || setQuantity.isPending}
                      onChange={(e) =>
                        setQuantity.mutate({ itemId: item.id, quantity: Number(e.target.value) })
                      }
                      aria-label="Quantity"
                    >
                      {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                    </select>
                    <span className="font-mono text-[11px] text-base-content/45">
                      × {formatMoney(item.unitPrice)}
                    </span>
                    <button
                      type="button"
                      className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-base-content/55 transition hover:text-error"
                      onClick={() => remove.mutate(item.id)}
                      disabled={remove.isPending}
                    >
                      <Trash2 size={13} /> Remove
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Right: Delivery & Order Summary */}
      <form
        onSubmit={handleSubmit(placeOrder)}
        className="h-fit overflow-hidden rounded-box border border-base-300 bg-base-100 lg:sticky lg:top-24 lg:col-span-5"
        noValidate
      >
        <div className="border-b border-base-300 bg-[#FAF8F4] px-5 py-3.5">
          <h2 className="font-display text-base font-bold">Cash-on-delivery checkout</h2>
        </div>

        <div className="space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone" required error={errors.phone?.message}>
              <input className="input w-full" inputMode="tel" {...register('phone')} />
            </Field>
            <Field label="Division" required error={errors.area?.message}>
              <select className="select w-full" defaultValue="" {...register('area')}>
                <option value="" disabled>
                  Select…
                </option>
                {AREAS.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Delivery address" required error={errors.address?.message}>
            <textarea className="textarea w-full" rows={2} {...register('address')} />
          </Field>

          <Field label="Note for the seller" hint="Optional" error={errors.note?.message}>
            <textarea className="textarea w-full" rows={2} maxLength={300} {...register('note')} />
          </Field>

          <div className="border-t border-base-300 pt-4">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-base-content/70">
                Total ({cart.data.count} item{cart.data.count === 1 ? '' : 's'})
              </span>
              <span className="font-mono text-xl font-bold tabular-nums text-base-content">
                {formatMoney(cart.data.subtotal)}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-base-content/55">
              Cash on delivery. Multi-shop bags automatically split into separate orders per shop.
            </p>
          </div>

          <button className="btn btn-primary h-11 w-full text-sm" disabled={isSubmitting || unavailable}>
            {isSubmitting && <span className="loading loading-spinner loading-sm" />}
            Place order · {formatMoney(cart.data.subtotal)}
          </button>
        </div>
      </form>
    </div>
  );
}

export function CartView() {
  return (
    <RequireRole role="customer">
      <div className="mb-7 border-b border-base-300 pb-5">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-base-content/50">
          Checkout
        </p>
        <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight">Shopping bag</h1>
      </div>
      <CartContent />
    </RequireRole>
  );
}
