'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  Layers,
  RotateCcw,
  Save,
  Search,
  Shirt,
  ShoppingBag,
  Sparkles,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Field } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/hooks/useAuth';
import { useMeta } from '@/hooks/useMeta';
import { api, errorMessage } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import type { Design, Order } from '@/lib/types';
import { AREAS, SIZES } from '@/lib/validation';
import { ICONS, PRINT_RATIO, SHIRT_COLORS, WORDART } from './constants';
import { ShirtStage } from './ShirtStage';
import { StudioMagnifier } from './StudioMagnifier';
import type { EditorLayer } from './types';

let counter = 0;
const newId = () => `l${Date.now().toString(36)}${counter++}`;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function loadAspect(src: string): Promise<number> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => resolve(img.naturalWidth / img.naturalHeight || 1);
    img.onerror = () => resolve(1);
    img.src = src;
  });
}

type InspectorTab = 'garment' | 'artwork' | 'layers';

function StudioInner() {
  const { user } = useAuth();
  const { data: meta } = useMeta();
  const router = useRouter();
  const params = useSearchParams();
  const qc = useQueryClient();

  const [activeTab, setActiveTab] = useState<InspectorTab>('garment');
  const [color, setColor] = useState('#ffffff');
  const [size, setSize] = useState<string>('M');
  const [layers, setLayers] = useState<EditorLayer[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [designId, setDesignId] = useState<string | null>(null);
  const [zoomEnabled, setZoomEnabled] = useState(false);
  const [orderOpen, setOrderOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [shipping, setShipping] = useState({ phone: '', address: '', area: '' });
  const fileRef = useRef<HTMLInputElement>(null);

  const selected = layers.find((l) => l.id === selectedId) ?? null;
  const pricing = meta?.pricing;

  const baseGarmentPrice = useMemo(() => {
    if (!pricing) return 0;
    const plain = pricing.plainColors.includes(color.toLowerCase());
    return plain ? pricing.basePrice.plain : pricing.basePrice.dyed;
  }, [pricing, color]);

  const unitPrice = useMemo(() => {
    if (!pricing) return 0;
    return baseGarmentPrice + layers.length * pricing.perLayer;
  }, [pricing, baseGarmentPrice, layers.length]);

  /* Load an existing design when opened via /design?edit=<id> */
  const editId = params.get('edit');
  useEffect(() => {
    if (!editId || !user) return;
    api
      .get<Design>(`/designs/${editId}`)
      .then(({ data }) => {
        setColor(data.color);
        setSize(data.size);
        setDesignId(data.id);
        setLayers(
          data.layers.map((l) => ({
            ...l,
            id: newId(),
            aspect: l.height > 0 ? (l.width * PRINT_RATIO) / l.height : 1,
          })),
        );
      })
      .catch((err) => toast.error(errorMessage(err)));
  }, [editId, user]);

  useEffect(() => {
    if (user) {
      setShipping({ phone: user.phone ?? '', address: user.address ?? '', area: user.area ?? '' });
    }
  }, [user]);

  const updateLayer = useCallback((id: string, patch: Partial<EditorLayer>) => {
    setLayers((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  }, []);

  const addLayer = async (kind: EditorLayer['kind'], src: string) => {
    if (pricing && layers.length >= pricing.maxLayers) {
      return toast.error(`You can add up to ${pricing.maxLayers} graphics`);
    }
    const aspect = await loadAspect(src);
    const width = 0.5;
    const height = (width * PRINT_RATIO) / aspect;
    const layer: EditorLayer = {
      id: newId(),
      kind,
      src,
      x: 0.25,
      y: clamp(0.3 - height / 2, 0, 0.6),
      width,
      height,
      rotation: 0,
      aspect,
    };
    setLayers((ls) => [...ls, layer]);
    setSelectedId(layer.id);
    setActiveTab('layers');
  };

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append('file', file);
      return (await api.upload<{ url: string }>('/designs/assets', form)).data;
    },
    onSuccess: ({ url }) => addLayer('upload', url),
    onError: (err) => toast.error(errorMessage(err)),
  });

  const body = () => ({
    color,
    size,
    layers: layers.map(({ kind, src, x, y, width, height, rotation }) => ({
      kind,
      src,
      x,
      y,
      width,
      height,
      rotation,
    })),
  });

  const requireCustomer = (): boolean => {
    if (!user) {
      toast('Log in to save or order your design');
      router.push(`/login?next=${encodeURIComponent('/design')}`);
      return false;
    }
    if (user.role !== 'customer') {
      toast.error('Only customer accounts can save or order custom designs');
      return false;
    }
    return true;
  };

  const persist = async (): Promise<string> => {
    const res = designId
      ? await api.put<Design>(`/designs/${designId}`, body())
      : await api.post<Design>('/designs', body());
    setDesignId(res.data.id);
    qc.invalidateQueries({ queryKey: ['designs'] });
    return res.data.id;
  };

  const save = useMutation({
    mutationFn: persist,
    onSuccess: () => toast.success('Design saved to your studio drafts'),
    onError: (err) => toast.error(errorMessage(err)),
  });

  const order = useMutation({
    mutationFn: async () => {
      const id = await persist();
      return (await api.post<Order>('/orders/custom', { designId: id, quantity, shipping })).data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      toast.success('Custom order placed! Our print team will confirm it shortly.');
      router.push('/customer/orders');
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const move = useCallback(
    (id: string, x: number, y: number) =>
      updateLayer(id, { x: clamp(x, -0.3, 1.1), y: clamp(y, -0.3, 1.1) }),
    [updateLayer],
  );

  const handleSelectLayer = useCallback((id: string | null) => {
    setSelectedId(id);
    if (id) setActiveTab('layers');
  }, []);

  const reorder = (id: string, dir: 1 | -1) =>
    setLayers((ls) => {
      const i = ls.findIndex((l) => l.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= ls.length) return ls;
      const copy = [...ls];
      [copy[i], copy[j]] = [copy[j]!, copy[i]!];
      return copy;
    });

  const remove = (id: string) => {
    setLayers((ls) => ls.filter((l) => l.id !== id));
    setSelectedId(null);
  };

  return (
    <div>
      {/* Studio Workbench Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-base-300 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Design Studio
            </h1>
            {designId && (
              <span className="rounded border border-base-300 bg-base-100 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-base-content/60">
                Draft saved
              </span>
            )}
          </div>
          <p className="mt-1 font-mono text-xs text-base-content/55">
            Size {size} · {color.toUpperCase()} · {layers.length} graphic
            {layers.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hidden text-right sm:block">
            <p className="font-mono text-[10px] uppercase tracking-widest text-base-content/50">
              Unit price
            </p>
            <p className="font-mono text-base font-bold tabular-nums text-base-content">
              {pricing ? formatMoney(unitPrice) : '—'}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm h-9 px-3.5"
            disabled={save.isPending}
            onClick={() => requireCustomer() && save.mutate()}
          >
            {save.isPending ? (
              <span className="loading loading-spinner loading-xs" />
            ) : (
              <Save size={14} />
            )}
            Save draft
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm h-9 px-4"
            onClick={() => requireCustomer() && setOrderOpen(true)}
          >
            <ShoppingBag size={14} /> Order tee
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left/Center: Garment Drafting Plinth */}
        <section className="sticky top-16 z-30 -mx-4 border-b border-base-300 bg-base-200/95 px-4 py-3 backdrop-blur-sm lg:static lg:z-30 lg:col-span-7 lg:mx-0 lg:border-b-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
          <div className="studio-plinth relative rounded-box p-4 sm:p-8">
            {/* Subtle print-registration corner ticks */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-3 size-3 border-l border-t border-base-content/25"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-3 size-3 border-r border-t border-base-content/25"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-3 left-3 size-3 border-b border-l border-base-content/25"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-3 right-3 size-3 border-b border-r border-base-content/25"
            />

            {/* Plinth Top Bar — Desktop Magnifier Toggle */}
            <div className="mb-3 hidden items-center justify-between lg:flex">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-base-content/50">
                {zoomEnabled ? 'Inspect Mode · Hover over the shirt' : 'Live Print Canvas'}
              </span>
              <button
                type="button"
                onClick={() => setZoomEnabled((v) => !v)}
                aria-pressed={zoomEnabled}
                title="Hover over the shirt to inspect print details at 2.5x zoom"
                className={`inline-flex items-center gap-1.5 rounded-[5px] border px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-wider transition ${
                  zoomEnabled
                    ? 'border-primary bg-primary text-primary-content'
                    : 'border-base-300 bg-base-100 text-base-content/75 hover:border-base-content/35 hover:text-base-content'
                }`}
              >
                <Search size={12} />
                {zoomEnabled ? 'Magnifier On' : 'Magnifier 2.5×'}
              </button>
            </div>

            <div className="mx-auto max-w-[min(100%,34dvh)] lg:max-w-[500px]">
              <StudioMagnifier enabled={zoomEnabled} color={color} layers={layers} zoomLevel={2.5}>
                <ShirtStage
                  color={color}
                  layers={layers}
                  selectedId={zoomEnabled ? null : selectedId}
                  interactive={!zoomEnabled}
                  onSelect={handleSelectLayer}
                  onMove={move}
                  className="shadow-[0_12px_32px_-16px_rgba(24,23,21,0.18)]"
                />
              </StudioMagnifier>
            </div>

            <div className="mt-4 hidden items-center justify-between border-t border-base-300/80 pt-3 font-mono text-[11px] text-base-content/55 lg:flex">
              <span>
                {zoomEnabled
                  ? 'Move cursor over the T-shirt fabric to zoom — leave shirt to hide'
                  : 'Drag artwork inside the dashed print zone to position'}
              </span>
              <span>
                {zoomEnabled ? 'Click Magnifier On to resume editing' : 'Click any graphic to resize or rotate'}
              </span>
            </div>
          </div>
        </section>

        {/* Right: Structured Inspector Rail */}
        <section className="relative z-10 flex flex-col gap-5 lg:col-span-5">
          <div className="overflow-hidden rounded-box border border-base-300 bg-base-100">
            {/* Segmented Inspector Tabs */}
            <div className="grid grid-cols-3 border-b border-base-300 bg-[#FAF8F4]" role="tablist">
              {(
                [
                  { id: 'garment', label: 'Garment', icon: Shirt },
                  { id: 'artwork', label: 'Artwork', icon: Sparkles },
                  { id: 'layers', label: `Layers (${layers.length})`, icon: Layers },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(id)}
                    className={`relative flex items-center justify-center gap-1.5 py-3 text-xs font-semibold transition ${
                      active
                        ? 'bg-base-100 text-base-content'
                        : 'text-base-content/55 hover:text-base-content'
                    }`}
                  >
                    <Icon size={14} className={active ? 'text-primary' : ''} />
                    <span>{label}</span>
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-[2px] bg-primary"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="p-5">
              {activeTab === 'garment' && (
                <div className="space-y-6">
                  <div>
                    <div className="mb-2.5 flex items-center justify-between">
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-base-content/65">
                        Cotton Colour
                      </h2>
                      <span className="font-mono text-[11px] uppercase text-base-content/55">
                        {color}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {SHIRT_COLORS.map((c) => {
                        const isSelected = color.toLowerCase() === c.toLowerCase();
                        return (
                          <button
                            key={c}
                            type="button"
                            aria-label={`Colour ${c}`}
                            aria-pressed={isSelected}
                            onClick={() => setColor(c)}
                            className={`size-8 rounded-full border transition ${
                              isSelected
                                ? 'scale-105 border-base-content ring-2 ring-primary ring-offset-2'
                                : 'border-base-content/20 hover:scale-105'
                            }`}
                            style={{ backgroundColor: c }}
                          />
                        );
                      })}
                      <label
                        className="relative grid size-8 cursor-pointer place-items-center overflow-hidden rounded-full border border-dashed border-base-content/35 bg-base-200 text-xs font-semibold text-base-content/70 transition hover:border-primary"
                        title="Custom hex colour"
                      >
                        <input
                          type="color"
                          className="absolute -inset-2 size-12 cursor-pointer opacity-0"
                          value={color}
                          onChange={(e) => setColor(e.target.value)}
                        />
                        <span>+</span>
                      </label>
                    </div>
                    {pricing && (
                      <p className="mt-2.5 text-xs text-base-content/55">
                        Plain white/black base: {formatMoney(pricing.basePrice.plain)} · Dyed
                        colours: {formatMoney(pricing.basePrice.dyed)}
                      </p>
                    )}
                  </div>

                  <div className="border-t border-base-300 pt-5">
                    <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-base-content/65">
                      Garment Size
                    </h2>
                    <div className="grid grid-cols-6 gap-1.5">
                      {SIZES.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setSize(s)}
                          className={`h-9 rounded-[6px] border font-mono text-xs font-semibold transition ${
                            size === s
                              ? 'border-neutral bg-neutral text-neutral-content'
                              : 'border-base-300 bg-base-100 text-base-content hover:border-base-content/40'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'artwork' && (
                <div className="space-y-4">
                  <GalleryTabs onPick={addLayer} />

                  <div className="border-t border-base-300 pt-4">
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        if (!requireCustomer()) return;
                        if (meta && file.size > meta.maxUploadMb * 1024 * 1024) {
                          return toast.error(`Image must be under ${meta.maxUploadMb} MB`);
                        }
                        upload.mutate(file);
                      }}
                    />
                    <button
                      type="button"
                      className="btn btn-outline btn-sm h-10 w-full gap-2 text-xs"
                      onClick={() => fileRef.current?.click()}
                      disabled={upload.isPending}
                    >
                      {upload.isPending ? (
                        <span className="loading loading-spinner loading-xs" />
                      ) : (
                        <Upload size={14} />
                      )}
                      Upload custom PNG, JPG or WebP
                    </button>
                    <p className="mt-1.5 text-center font-mono text-[10px] text-base-content/50">
                      Transparent PNGs work best · Max {meta?.maxUploadMb ?? 4} MB
                    </p>
                  </div>
                </div>
              )}

              {activeTab === 'layers' && (
                <div className="space-y-4">
                  {selected ? (
                    <div className="rounded-[6px] border border-primary/30 bg-[#FAF8F4] p-4">
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-primary">
                          Selected graphic
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            onClick={() => reorder(selected.id, 1)}
                            title="Bring forward"
                            aria-label="Bring forward"
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            onClick={() => reorder(selected.id, -1)}
                            title="Send backward"
                            aria-label="Send backward"
                          >
                            <ArrowDown size={13} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            onClick={() => updateLayer(selected.id, { rotation: 0 })}
                            title="Reset rotation"
                            aria-label="Reset rotation"
                          >
                            <RotateCcw size={13} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs text-error"
                            onClick={() => remove(selected.id)}
                            title="Delete graphic"
                            aria-label="Delete graphic"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <label className="block">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-base-content/75">Scale</span>
                            <span className="font-mono tabular-nums text-base-content/60">
                              {Math.round(selected.width * 100)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={5}
                            max={100}
                            className="range range-primary range-xs mt-1.5 w-full"
                            value={Math.round(selected.width * 100)}
                            onChange={(e) => {
                              const width = Number(e.target.value) / 100;
                              updateLayer(selected.id, {
                                width,
                                height: (width * PRINT_RATIO) / selected.aspect,
                              });
                            }}
                          />
                        </label>

                        <label className="block">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-base-content/75">Rotation</span>
                            <span className="font-mono tabular-nums text-base-content/60">
                              {Math.round((selected.rotation * 180) / Math.PI)}°
                            </span>
                          </div>
                          <input
                            type="range"
                            min={-180}
                            max={180}
                            className="range range-primary range-xs mt-1.5 w-full"
                            value={Math.round((selected.rotation * 180) / Math.PI)}
                            onChange={(e) =>
                              updateLayer(selected.id, {
                                rotation: (Number(e.target.value) * Math.PI) / 180,
                              })
                            }
                          />
                        </label>
                      </div>
                    </div>
                  ) : null}

                  {layers.length === 0 ? (
                    <div className="rounded-[6px] border border-dashed border-base-300 px-4 py-8 text-center">
                      <p className="text-sm font-medium text-base-content/75">No graphics placed</p>
                      <p className="mt-1 text-xs text-base-content/55">
                        Switch to Artwork to add icons, word-art, or upload your own image.
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('artwork')}
                        className="btn btn-outline btn-xs mt-3"
                      >
                        Browse artwork
                      </button>
                    </div>
                  ) : (
                    <ul className="divide-y divide-base-300 rounded-[6px] border border-base-300">
                      {layers.map((layer, idx) => (
                        <li
                          key={layer.id}
                          className={`flex items-center justify-between gap-2 px-3 py-2 text-xs transition ${
                            selectedId === layer.id ? 'bg-primary/6' : 'hover:bg-base-200/60'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedId(layer.id)}
                            className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={layer.src}
                              alt=""
                              className="size-8 shrink-0 rounded border border-base-300 bg-base-200 object-contain p-0.5"
                            />
                            <div className="min-w-0">
                              <p className="truncate font-medium capitalize text-base-content">
                                Layer {idx + 1} · {layer.kind}
                              </p>
                              <p className="font-mono text-[10px] text-base-content/50">
                                {Math.round(layer.width * 100)}% width
                              </p>
                            </div>
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs text-error"
                            onClick={() => remove(layer.id)}
                            aria-label={`Remove layer ${idx + 1}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Print Spec & Pricing Ticket */}
          <div className="rounded-box border border-base-300 bg-base-100 p-5">
            <p className="font-mono text-[11px] font-medium uppercase tracking-widest text-base-content/50">
              Print spec &amp; pricing
            </p>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-base-content/65">Base T-shirt ({size})</dt>
                <dd className="font-mono tabular-nums">
                  {pricing ? formatMoney(baseGarmentPrice) : '…'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-base-content/65">
                  Graphics ({layers.length} × {pricing ? formatMoney(pricing.perLayer) : '…'})
                </dt>
                <dd className="font-mono tabular-nums">
                  {pricing ? formatMoney(layers.length * pricing.perLayer) : '…'}
                </dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-base-300 pt-3">
                <dt className="font-display font-bold text-base-content">Price per shirt</dt>
                <dd className="font-mono text-lg font-bold tabular-nums text-primary">
                  {formatMoney(unitPrice)}
                </dd>
              </div>
            </dl>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                className="btn btn-outline btn-sm h-10"
                disabled={save.isPending}
                onClick={() => requireCustomer() && save.mutate()}
              >
                {save.isPending ? (
                  <span className="loading loading-spinner loading-xs" />
                ) : (
                  <Save size={15} />
                )}
                Save draft
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm h-10"
                onClick={() => requireCustomer() && setOrderOpen(true)}
              >
                <ShoppingBag size={15} /> Place order
              </button>
            </div>
            <p className="mt-2.5 text-center font-mono text-[10px] text-base-content/50">
              Cash on delivery · Final total verified server-side
            </p>
          </div>
        </section>
      </div>

      {/* Custom Order Checkout Modal */}
      <Modal
        open={orderOpen}
        onClose={() => setOrderOpen(false)}
        title="Order custom T-shirt"
        footer={
          <>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOrderOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm px-4"
              disabled={order.isPending || !shipping.phone || !shipping.address || !shipping.area}
              onClick={() => order.mutate()}
            >
              {order.isPending && <span className="loading loading-spinner loading-xs" />}
              Confirm order · {formatMoney(unitPrice * quantity)}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-[6px] border border-base-300 bg-[#FAF8F4] px-3.5 py-2.5 text-xs">
            <span className="text-base-content/70">
              Size <strong className="text-base-content">{size}</strong> · {layers.length} graphic
              {layers.length === 1 ? '' : 's'}
            </span>
            <span className="font-mono font-semibold tabular-nums text-base-content">
              {formatMoney(unitPrice)} each
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Quantity" required>
              <input
                type="number"
                min={1}
                max={pricing?.maxQuantity ?? 100}
                className="input w-full font-mono tabular-nums"
                value={quantity}
                onChange={(e) =>
                  setQuantity(clamp(Number(e.target.value) || 1, 1, pricing?.maxQuantity ?? 100))
                }
              />
            </Field>
            <Field label="Phone" required>
              <input
                className="input w-full"
                inputMode="tel"
                value={shipping.phone}
                onChange={(e) => setShipping({ ...shipping, phone: e.target.value })}
              />
            </Field>
          </div>

          <Field label="Division / Area" required>
            <select
              className="select w-full"
              value={shipping.area}
              onChange={(e) => setShipping({ ...shipping, area: e.target.value })}
            >
              <option value="" disabled>
                Select…
              </option>
              {AREAS.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </Field>

          <Field label="Delivery address" required>
            <textarea
              className="textarea w-full"
              rows={2}
              value={shipping.address}
              onChange={(e) => setShipping({ ...shipping, address: e.target.value })}
            />
          </Field>

          <p className="text-xs text-base-content/55">
            Payment is cash on delivery. Our print team reviews and confirms custom orders before
            going to press.
          </p>
        </div>
      </Modal>
    </div>
  );
}

function GalleryTabs({ onPick }: { onPick: (kind: 'icon' | 'wordart', src: string) => void }) {
  const [tab, setTab] = useState<'icon' | 'wordart'>('icon');
  const list = tab === 'icon' ? ICONS : WORDART;

  return (
    <div>
      <div className="mb-3 grid grid-cols-2 gap-1 rounded-[6px] border border-base-300 bg-[#FAF8F4] p-1">
        <button
          type="button"
          className={`flex items-center justify-center gap-1.5 rounded-[4px] py-1.5 text-xs font-semibold transition ${
            tab === 'icon' ? 'bg-base-100 text-base-content shadow-xs' : 'text-base-content/60'
          }`}
          onClick={() => setTab('icon')}
        >
          <ImagePlus size={13} /> Icons
        </button>
        <button
          type="button"
          className={`flex items-center justify-center gap-1.5 rounded-[4px] py-1.5 text-xs font-semibold transition ${
            tab === 'wordart' ? 'bg-base-100 text-base-content shadow-xs' : 'text-base-content/60'
          }`}
          onClick={() => setTab('wordart')}
        >
          <Type size={13} /> Word art
        </button>
      </div>

      <div className="grid max-h-56 w-full grid-cols-4 gap-2 overflow-y-auto pr-0.5">
        {list.map((src) => (
          <button
            key={src}
            type="button"
            className="aspect-square rounded-[6px] border border-base-300 bg-[#FAF8F4] p-1.5 transition hover:border-primary hover:bg-base-100"
            onClick={() => onPick(tab, src)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" loading="lazy" className="size-full object-contain" />
          </button>
        ))}
      </div>
    </div>
  );
}

export function DesignStudio() {
  return (
    <Suspense>
      <StudioInner />
    </Suspense>
  );
}
