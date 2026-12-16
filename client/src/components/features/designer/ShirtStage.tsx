'use client';
import { useRef } from 'react';
import { PRINT_AREA, PRINT_RATIO } from './constants';
import type { EditorLayer } from './types';

interface ShirtStageProps {
  color: string;
  layers: Pick<EditorLayer, 'id' | 'src' | 'x' | 'y' | 'width' | 'height' | 'rotation'>[];
  selectedId?: string | null;
  interactive?: boolean;
  onSelect?: (id: string | null) => void;
  onMove?: (id: string, x: number, y: number) => void;
  className?: string;
}

/**
 * Compute realistic cotton dye rendering for `mix-blend-mode: multiply`.
 * Pure `#000000` multiplied over the shirt photo produces zero everywhere, hiding
 * collar ribbing, seams, and folds. Lifting very dark dyes to a deep charcoal floor
 * and adding a subtle fabric highlight pass keeps black tees crisp and photographic
 * without changing the stored `#000000` color value expected by server pricing.
 */
function getFabricDyeStyle(hex: string): { dyeColor: string; highlightOpacity: number } {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;

  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return { dyeColor: hex, highlightOpacity: 0 };
  }

  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

  // Lift near-black channels to realistic dyed charcoal (~#2e2e32) so folds remain visible.
  const floor = 46;
  const lift = (v: number) => Math.round(floor + (v / 255) * (255 - floor));
  const dyeColor =
    luminance < 0.22
      ? `rgb(${lift(r)}, ${lift(g)}, ${Math.min(255, lift(b) + 3)})`
      : hex;

  // Darker garments benefit from a subtle fabric fold sheen masked cleanly by mask.png.
  const highlightOpacity = luminance < 0.45 ? Number(((0.45 - luminance) * 0.55).toFixed(2)) : 0;

  return { dyeColor, highlightOpacity };
}

/**
 * Layered shirt preview:
 *   shirt photo -> dye (multiply) -> subtle cotton fold sheen -> mask (clips outside shirt) -> artwork
 * Used both for editing (interactive) and for read-only previews (orders, saved designs).
 */
export function ShirtStage({
  color,
  layers,
  selectedId,
  interactive,
  onSelect,
  onMove,
  className = '',
}: ShirtStageProps) {
  const printRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    id: string;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const { dyeColor, highlightOpacity } = getFabricDyeStyle(color);

  const startDrag = (e: React.PointerEvent, layer: ShirtStageProps['layers'][number]) => {
    if (!interactive) return;
    e.preventDefault();
    e.stopPropagation();
    onSelect?.(layer.id);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = {
      id: layer.id,
      startX: e.clientX,
      startY: e.clientY,
      originX: layer.x,
      originY: layer.y,
    };
  };

  const moveDrag = (e: React.PointerEvent) => {
    const d = drag.current;
    const box = printRef.current?.getBoundingClientRect();
    if (!d || !box) return;
    onMove?.(
      d.id,
      d.originX + (e.clientX - d.startX) / box.width,
      d.originY + (e.clientY - d.startY) / box.height,
    );
  };

  const endDrag = () => {
    drag.current = null;
  };

  return (
    <div
      className={`relative aspect-square w-full select-none overflow-hidden rounded-[6px] bg-white ${className}`}
      onPointerDown={() => interactive && onSelect?.(null)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/designer/shirt.png" alt="" className="absolute inset-0 size-full" draggable={false} />
      <div
        className="absolute inset-0 transition-colors duration-300"
        style={{ backgroundColor: dyeColor, mixBlendMode: 'multiply' }}
      />
      {highlightOpacity > 0 && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/designer/shirt.png"
          alt=""
          className="pointer-events-none absolute inset-0 size-full"
          style={{ mixBlendMode: 'soft-light', opacity: highlightOpacity }}
          draggable={false}
        />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/designer/mask.png"
        alt=""
        className="pointer-events-none absolute inset-0 size-full"
        draggable={false}
      />

      <div
        ref={printRef}
        className={`absolute overflow-hidden ${
          interactive ? 'outline-1 outline-dashed outline-neutral/25' : ''
        }`}
        style={{
          left: `${PRINT_AREA.left * 100}%`,
          top: `${PRINT_AREA.top * 100}%`,
          width: `${PRINT_AREA.width * 100}%`,
          height: `${PRINT_AREA.height * 100}%`,
        }}
      >
        {layers.map((layer) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={layer.id}
            src={layer.src}
            alt=""
            draggable={false}
            onPointerDown={(e) => startDrag(e, layer)}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className={`absolute max-w-none ${
              interactive ? 'cursor-move touch-none' : 'pointer-events-none'
            } ${interactive && selectedId === layer.id ? 'outline-2 outline-primary' : ''}`}
            style={{
              left: `${layer.x * 100}%`,
              top: `${layer.y * 100}%`,
              width: `${layer.width * 100}%`,
              height: `${layer.height * 100}%`,
              transform: `rotate(${layer.rotation}rad)`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

export { PRINT_RATIO };
