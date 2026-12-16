'use client';

import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Palette,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ShirtStage } from '@/components/features/designer/ShirtStage';

interface Specimen {
  id: number;
  code: string;
  name: string;
  fabric: string;
  swatch: string;
  price: string;
  src: string;
}

const SPECIMENS: Specimen[] = [
  {
    id: 1,
    code: 'SPEC-01',
    name: 'Charcoal Phantom',
    fabric: 'Charcoal Cotton · Chest Print',
    swatch: '#2c2c30',
    price: '৳250',
    src: '/images/sample-1.png',
  },
  {
    id: 2,
    code: 'SPEC-02',
    name: 'Chalk Midnight',
    fabric: 'Chalk White · Ink Splatter',
    swatch: '#ecece8',
    price: '৳250',
    src: '/images/sample-2.png',
  },
  {
    id: 3,
    code: 'SPEC-03',
    name: 'Vermilion Crest',
    fabric: 'Dyed Orange · Pocket Emblem',
    swatch: '#e05800',
    price: '৳300',
    src: '/images/sample-3.png',
  },
  {
    id: 4,
    code: 'SPEC-04',
    name: 'Sea Glass Drift',
    fabric: 'Lagoon Dye · Full Graphic',
    swatch: '#4fb5ca',
    price: '৳300',
    src: '/images/sample-4.png',
  },
  {
    id: 5,
    code: 'SPEC-05',
    name: 'Mulberry Signal',
    fabric: 'Mulberry Cotton · Retro Print',
    swatch: '#763e52',
    price: '৳300',
    src: '/images/sample-5.png',
  },
];

const LIVE_DYES = [
  { name: 'Charcoal Black', hex: '#000000', plain: true },
  { name: 'Chalk White', hex: '#ffffff', plain: true },
  { name: 'Vermilion', hex: '#c84326', plain: false },
  { name: 'Forest Dye', hex: '#2e6f4e', plain: false },
  { name: 'Indigo Wash', hex: '#274659', plain: false },
  { name: 'Cobalt', hex: '#1e88e5', plain: false },
  { name: 'Mulberry', hex: '#8e24aa', plain: false },
];

const LIVE_ARTWORKS = [
  { name: 'Emblem 01', src: '/designer/icons/1.png' },
  { name: 'Emblem 04', src: '/designer/icons/4.png' },
  { name: 'Emblem 07', src: '/designer/icons/7.png' },
  { name: 'Wordart 02', src: '/designer/wordart/2.png' },
];

const CYCLE_MS = 4800;

/**
 * Interactive Hero Garment Showcase:
 *  - Lookbook Mode: 3D pointer-tilting spotlight of the 5 printed specimen tees,
 *    auto-cycling with a crisp progress bar and clickable thumbnail rail.
 *  - Live Dye Mode: Mini interactive preview powered by ShirtStage so visitors can test
 *    real cotton dyes (including realistic Charcoal Black) and swap artwork right on the landing page.
 */
export function HeroShowcase() {
  const [mode, setMode] = useState<'lookbook' | 'studio'>('lookbook');
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  // 3D tilt state for the garment plinth
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, glowX: 50, glowY: 50 });

  // Live Dye mini-studio state
  const [dyeHex, setDyeHex] = useState('#000000');
  const [artIndex, setArtIndex] = useState(0);

  const stageRef = useRef<HTMLDivElement>(null);
  const active = SPECIMENS[activeIndex];
  const currentDye = LIVE_DYES.find((d) => d.hex === dyeHex) ?? LIVE_DYES[0];
  const currentArt = LIVE_ARTWORKS[artIndex];

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % SPECIMENS.length);
  }, []);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + SPECIMENS.length) % SPECIMENS.length);
  }, []);

  // Auto-advance lookbook specimens unless paused or in Live Dye mode
  useEffect(() => {
    if (mode !== 'lookbook' || paused) return;
    const timer = window.setInterval(goNext, CYCLE_MS);
    return () => window.clearInterval(timer);
  }, [mode, paused, goNext, activeIndex]);

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;

    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    const clampedX = Math.max(0, Math.min(100, px));
    const clampedY = Math.max(0, Math.min(100, py));

    const ry = ((clampedX - 50) / 50) * 9; // max +-9deg
    const rx = ((50 - clampedY) / 50) * 7; // max +-7deg
    setTilt({ rx, ry, glowX: clampedX, glowY: clampedY });
  };

  const handleStagePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, glowX: 50, glowY: 50 });
  };

  return (
    <div
      className="rise rise-delay-2 flex flex-col overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-[0_24px_60px_-32px_rgba(24,23,21,0.22)]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Stage Top Chrome — Print-House Proof Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-base-300 bg-base-100 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="relative flex size-2" aria-hidden="true">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-primary" />
          </span>
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-base-content/75">
            {mode === 'lookbook' ? `${active.code} · ${active.name}` : 'Interactive Dye Proof'}
          </span>
        </div>

        {/* Mode Switcher: Lookbook vs Live Dye */}
        <div className="flex items-center gap-1 rounded-[6px] border border-base-300 bg-base-200 p-0.5">
          <button
            type="button"
            onClick={() => setMode('lookbook')}
            className={`inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-wider transition ${
              mode === 'lookbook'
                ? 'bg-neutral text-neutral-content'
                : 'text-base-content/65 hover:text-base-content'
            }`}
          >
            <Sparkles size={11} />
            Lookbook
          </button>
          <button
            type="button"
            onClick={() => setMode('studio')}
            className={`inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-wider transition ${
              mode === 'studio'
                ? 'bg-neutral text-neutral-content'
                : 'text-base-content/65 hover:text-base-content'
            }`}
          >
            <Palette size={11} />
            Try Live Dye
          </button>
        </div>
      </div>

      {/* Main Garment Stage with 3D Perspective Tilt */}
      <div
        ref={stageRef}
        onPointerMove={handleStagePointerMove}
        onPointerLeave={handleStagePointerLeave}
        className="drafting-grid relative flex min-h-[340px] cursor-default items-center justify-center overflow-hidden bg-[#ECE8DF] px-6 py-7 sm:min-h-[410px]"
        style={{ perspective: '1000px' }}
      >
        {/* Subtle registration corner crop marks */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-3.5 size-3 border-l border-t border-base-content/25"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3.5 top-3.5 size-3 border-r border-t border-base-content/25"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3.5 left-3.5 size-3 border-b border-l border-base-content/25"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3.5 right-3.5 size-3 border-b border-r border-base-content/25"
        />

        {/* Directional studio overhead light sheen following pointer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            background: `radial-gradient(380px circle at ${tilt.glowX}% ${tilt.glowY}%, rgba(255,255,255,0.42), transparent 65%)`,
          }}
        />

        {mode === 'lookbook' ? (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous specimen"
              className="absolute left-3 top-1/2 z-20 flex size-8 -translate-y-1/2 items-center justify-center rounded-full border border-base-300 bg-base-100/90 text-base-content/70 transition hover:border-base-content/40 hover:bg-base-100 hover:text-base-content"
            >
              <ChevronLeft size={16} />
            </button>

            <button
              type="button"
              onClick={goNext}
              aria-label="Next specimen"
              className="absolute right-3 top-1/2 z-20 flex size-8 -translate-y-1/2 items-center justify-center rounded-full border border-base-300 bg-base-100/90 text-base-content/70 transition hover:border-base-content/40 hover:bg-base-100 hover:text-base-content"
            >
              <ChevronRight size={16} />
            </button>

            {/* 3D Tilting Garment Showcase */}
            <div
              className="relative z-10 w-full max-w-[300px] transition-transform duration-200 ease-out sm:max-w-[330px]"
              style={{
                transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                transformStyle: 'preserve-3d',
              }}
            >
              <div className={paused ? '' : 'garment-float'}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  key={active.id}
                  src={active.src}
                  alt={`Printed T-shirt specimen — ${active.name}`}
                  width={420}
                  height={420}
                  className="specimen-in mx-auto aspect-square w-full object-contain drop-shadow-[0_22px_26px_rgba(24,23,21,0.18)]"
                />
              </div>
            </div>

            {/* Specimen Info Pill anchored bottom-left */}
            <div className="absolute bottom-3.5 left-4 z-20 flex items-center gap-2.5 rounded-[6px] border border-base-300/90 bg-base-100/92 px-3 py-1.5 backdrop-blur-[2px]">
              <span
                className="size-3 shrink-0 rounded-full border border-base-content/20"
                style={{ backgroundColor: active.swatch }}
                aria-hidden="true"
              />
              <div className="leading-tight">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-base-content">
                  {active.fabric}
                </p>
                <p className="font-mono text-[10px] tabular-nums text-base-content/55">
                  Est. {active.price} · Cash on Delivery
                </p>
              </div>
            </div>
          </>
        ) : (
          /* Live Studio Dye Preview powered by real ShirtStage */
          <div className="relative z-10 flex w-full max-w-[300px] flex-col items-center sm:max-w-[330px]">
            <div
              className="w-full overflow-hidden rounded-[8px] border border-base-300 bg-white p-2 shadow-[0_22px_32px_-16px_rgba(24,23,21,0.22)] transition-transform duration-200 ease-out"
              style={{
                transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              }}
            >
              <ShirtStage
                color={dyeHex}
                layers={[
                  {
                    id: 'hero-demo',
                    src: currentArt.src,
                    x: 0.22,
                    y: 0.16,
                    width: 0.56,
                    height: 0.44,
                    rotation: 0,
                  },
                ]}
              />
            </div>

            <div className="mt-3 flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-base-content/65">
              <span>{currentDye.name}</span>
              <span>·</span>
              <span className="font-semibold text-base-content">
                {currentDye.plain ? '৳250' : '৳300'} est.
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Interactive Dock */}
      {mode === 'lookbook' ? (
        <div className="border-t border-base-300 bg-base-100">
          {/* Smooth hairline auto-advance timer bar */}
          <div className="h-[2px] w-full bg-base-200">
            <div
              key={`${active.id}-${mode}`}
              className={`progress-fill h-full bg-primary ${paused ? 'progress-fill-paused' : ''}`}
              style={{ ['--progress-duration' as string]: `${CYCLE_MS}ms` }}
            />
          </div>

          <div className="grid grid-cols-6 gap-2 p-3">
            {SPECIMENS.map((item, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`View specimen ${item.name}`}
                  aria-current={isSelected ? 'true' : undefined}
                  className={`group relative flex aspect-square flex-col items-center justify-center overflow-hidden rounded-[6px] border p-1.5 transition ${
                    isSelected
                      ? 'border-primary bg-[#ECE8DF] ring-1 ring-primary/30'
                      : 'border-base-300 bg-base-200/70 hover:border-base-content/35 hover:bg-[#ECE8DF]'
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.src}
                    alt=""
                    width={80}
                    height={80}
                    className="size-full object-contain transition duration-300 group-hover:scale-105"
                  />
                </button>
              );
            })}

            <Link
              href="/design"
              className="group flex aspect-square flex-col items-center justify-center rounded-[6px] border border-neutral bg-neutral p-1.5 text-center text-neutral-content transition hover:border-primary hover:bg-primary"
            >
              <ArrowRight
                size={15}
                className="transition-transform duration-200 group-hover:translate-x-0.5"
              />
              <span className="mt-1 font-mono text-[9px] font-semibold uppercase tracking-wider">
                Studio
              </span>
            </Link>
          </div>
        </div>
      ) : (
        /* Live Dye Swatch & Artwork Bar */
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-base-300 bg-base-100 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-base-content/55">
              Cotton Dye
            </span>
            <div className="flex items-center gap-1.5">
              {LIVE_DYES.map((dye) => {
                const selected = dye.hex === dyeHex;
                return (
                  <button
                    key={dye.hex}
                    type="button"
                    onClick={() => setDyeHex(dye.hex)}
                    title={dye.name}
                    aria-label={`Select ${dye.name}`}
                    className={`size-5 rounded-full border transition-transform ${
                      selected
                        ? 'scale-110 border-primary ring-2 ring-primary/35'
                        : 'border-base-content/25 hover:scale-110'
                    }`}
                    style={{ backgroundColor: dye.hex === '#000000' ? '#2c2c30' : dye.hex }}
                  />
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setArtIndex((i) => (i + 1) % LIVE_ARTWORKS.length)}
              className="btn btn-outline btn-xs h-7 px-2.5 font-mono text-[10px] uppercase tracking-wider"
            >
              Swap Print ({artIndex + 1}/{LIVE_ARTWORKS.length})
            </button>
            <Link
              href="/design"
              className="btn btn-primary btn-xs h-7 px-2.5 font-mono text-[10px] uppercase tracking-wider"
            >
              Customize Full <ArrowRight size={11} />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
