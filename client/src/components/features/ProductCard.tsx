"use client";
import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { useAuth } from "@/hooks/useAuth";
import { useCartMutations } from "@/hooks/useCart";
import { cssColor, formatMoney } from "@/lib/format";
import type { Product } from "@/lib/types";

export function ColorDots({ colors }: { colors: string[] }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {colors.map((c) => (
        <span
          key={c}
          title={c}
          className="size-3.5 rounded-full border border-base-content/20"
          style={{ backgroundColor: cssColor(c) ?? "transparent" }}
        />
      ))}
    </div>
  );
}

export function ProductCard({ product }: { product: Product }) {
  const { user } = useAuth();
  const { add } = useCartMutations();
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState(product.sizes[0] ?? "");
  const [color, setColor] = useState(product.colors[0] ?? "");
  const [quantity, setQuantity] = useState(1);

  return (
    <article className="group flex flex-col overflow-hidden rounded-box border border-base-300 bg-base-100 transition hover:border-base-content/30">
      <div className="aspect-square overflow-hidden bg-[#ECE8DF] p-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.image.url}
          alt={product.name}
          loading="lazy"
          decoding="async"
          className="size-full object-contain transition duration-300 group-hover:scale-[1.03]"
        />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 font-display text-[15px] font-semibold text-base-content">
            {product.name}
          </h3>
          <p className="shrink-0 font-mono text-sm font-semibold tabular-nums text-base-content">
            {formatMoney(product.price)}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2">
          <ColorDots colors={product.colors} />
          <p className="truncate font-mono text-[11px] text-base-content/50">
            {product.sizes.join(" · ")}
          </p>
        </div>

        <div className="mt-auto pt-2.5">
          {user?.role === "customer" ? (
            <button
              type="button"
              className="btn btn-neutral btn-sm w-full text-xs"
              onClick={() => setOpen(true)}
            >
              <ShoppingBag size={14} /> Add to bag
            </button>
          ) : !user ? (
            <Link
              href={`/login?next=/shops/${product.seller?.id ?? ""}`}
              className="btn btn-outline btn-sm w-full text-xs"
            >
              Sign in to order
            </Link>
          ) : null}
        </div>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={product.name}
        footer={
          <>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm px-4"
              disabled={add.isPending || !size}
              onClick={() =>
                add.mutate(
                  {
                    productId: product.id,
                    size,
                    color: color || undefined,
                    quantity,
                  },
                  { onSuccess: () => setOpen(false) },
                )
              }
            >
              {add.isPending && (
                <span className="loading loading-spinner loading-xs" />
              )}
              Add to bag · {formatMoney(product.price * quantity)}
            </button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="flex items-center gap-3.5 rounded-box border border-base-300 bg-[#FAF8F4] p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={product.image.url}
              alt=""
              className="size-16 rounded-[6px] bg-[#ECE8DF] object-contain p-1"
            />
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-semibold">
                {product.name}
              </p>
              <p className="font-mono text-sm font-semibold tabular-nums text-primary">
                {formatMoney(product.price)}{" "}
                <span className="text-xs font-normal text-base-content/50">
                  per shirt
                </span>
              </p>
            </div>
          </div>

          <div>
            <p className="mb-2 text-[13px] font-medium text-base-content/85">
              Size
            </p>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`h-9 min-w-11 rounded-[6px] border px-3 font-mono text-xs font-semibold transition ${
                    size === s
                      ? "border-neutral bg-neutral text-neutral-content"
                      : "border-base-300 bg-base-100 text-base-content hover:border-base-content/40"
                  }`}
                  onClick={() => setSize(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {product.colors.length > 0 && (
            <div>
              <p className="mb-2 text-[13px] font-medium text-base-content/85">
                Colour
              </p>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`inline-flex h-9 items-center gap-2 rounded-[6px] border px-3 text-xs font-medium capitalize transition ${
                      color === c
                        ? "border-neutral bg-neutral text-neutral-content"
                        : "border-base-300 bg-base-100 text-base-content hover:border-base-content/40"
                    }`}
                    onClick={() => setColor(c)}
                  >
                    <span
                      className="size-3 rounded-full border border-black/20"
                      style={{ backgroundColor: cssColor(c) ?? "transparent" }}
                    />
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-end justify-between gap-4 border-t border-base-300 pt-4">
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium text-base-content/85">
                Quantity
              </span>
              <input
                type="number"
                min={1}
                max={20}
                className="input input-sm h-9 w-24 font-mono tabular-nums"
                value={quantity}
                onChange={(e) =>
                  setQuantity(
                    Math.min(20, Math.max(1, Number(e.target.value) || 1)),
                  )
                }
              />
            </label>
            <div className="text-right">
              <p className="font-mono text-[11px] uppercase tracking-wider text-base-content/50">
                Subtotal
              </p>
              <p className="font-mono text-lg font-bold tabular-nums text-base-content">
                {formatMoney(product.price * quantity)}
              </p>
            </div>
          </div>
        </div>
      </Modal>
    </article>
  );
}
