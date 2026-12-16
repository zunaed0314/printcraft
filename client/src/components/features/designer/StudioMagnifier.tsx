'use client';

import { useEffect, useRef, useState } from 'react';
import { ShirtStage } from './ShirtStage';
import type { EditorLayer } from './types';

interface StudioMagnifierProps {
  enabled: boolean;
  color: string;
  layers: Pick<EditorLayer, 'id' | 'src' | 'x' | 'y' | 'width' | 'height' | 'rotation'>[];
  zoomLevel?: number;
  children: React.ReactNode;
}

const MASK_GRID = 100;

/**
 * Pixel-accurate garment magnifier for the Design Studio.
 *
 * Uses `/designer/mask.png` on an offscreen 100x100 canvas to test whether the
 * cursor is actually over the T-shirt fabric (transparent region of mask.png)
 * vs. the empty white margin around it — so the magnifier disappears immediately
 * when the cursor leaves the shirt silhouette.
 *
 * Unlike a single-image `backgroundImage` magnifier, the zoom preview renders a
 * live scaled `<ShirtStage>`, so dyed cotton colour, collar folds, and every
 * placed/rotated graphic layer all zoom together accurately.
 */
export function StudioMagnifier({
  enabled,
  color,
  layers,
  zoomLevel = 2.5,
  children,
}: StudioMagnifierProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const maskAlphaRef = useRef<Uint8ClampedArray | null>(null);

  const [active, setActive] = useState(false);
  // Clamped lens center (0..1) so the indicator box never clips out of bounds
  const [center, setCenter] = useState({ x: 0.5, y: 0.5 });

  // Sample `/designer/mask.png` once so we can tell cloth vs. white margin instantaneously
  useEffect(() => {
    let cancelled = false;
    const img = new window.Image();
    img.src = '/designer/mask.png';
    img.onload = () => {
      if (cancelled) return;
      const canvas = document.createElement('canvas');
      canvas.width = MASK_GRID;
      canvas.height = MASK_GRID;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, MASK_GRID, MASK_GRID);
      maskAlphaRef.current = ctx.getImageData(0, 0, MASK_GRID, MASK_GRID).data;
    };
    return () => {
      cancelled = true;
    };
  }, []);

  // Hide zoom immediately if magnifier mode is turned off
  useEffect(() => {
    if (!enabled) setActive(false);
  }, [enabled]);

  const isOverShirtCloth = (nx: number, ny: number): boolean => {
    const data = maskAlphaRef.current;
    if (!data) {
      // Fallback bounding box while mask.png loads
      return nx >= 0.11 && nx <= 0.89 && ny >= 0.09 && ny <= 0.91;
    }
    const px = Math.min(MASK_GRID - 1, Math.max(0, Math.floor(nx * MASK_GRID)));
    const py = Math.min(MASK_GRID - 1, Math.max(0, Math.floor(ny * MASK_GRID)));
    const alpha = data[(py * MASK_GRID + px) * 4 + 3];
    // In mask.png, the T-shirt cutout is transparent (alpha ~ 0) and outer margin is opaque white (255)
    return alpha < 128;
  };

  const half = 0.5 / zoomLevel;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!enabled) return;
    const rect = boxRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;

    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;

    if (nx < 0 || nx > 1 || ny < 0 || ny > 1 || !isOverShirtCloth(nx, ny)) {
      if (active) setActive(false);
      return;
    }

    const clampedX = Math.min(1 - half, Math.max(half, nx));
    const clampedY = Math.min(1 - half, Math.max(half, ny));
    setCenter({ x: clampedX, y: clampedY });
    if (!active) setActive(true);
  };

  const handlePointerLeave = () => {
    setActive(false);
  };

  // Exact percentage shift of the scaled (zoomLevel * 100%) inner stage
  const shiftX = -(center.x - half) * 100;
  const shiftY = -(center.y - half) * 100;

  return (
    <div
      ref={boxRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative ${enabled ? 'cursor-crosshair' : ''}`}
    >
      {children}

      {/* On-shirt inspection lens reticle (only shown when pointer is on actual T-shirt cloth) */}
      {enabled && active && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-20 rounded-[4px] border-2 border-primary/85 bg-white/15 shadow-[0_0_0_1px_rgba(24,23,21,0.2)]"
          style={{
            width: `${100 / zoomLevel}%`,
            height: `${100 / zoomLevel}%`,
            left: `${center.x * 100}%`,
            top: `${center.y * 100}%`,
            transform: 'translate(-50%, -50%)',
          }}
        />
      )}

      {/* Side-by-side live 2.5x zoom preview pane (desktop: floats cleanly beside stage over right rail) */}
      {enabled && active && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-full top-0 z-40 ml-6 hidden w-[300px] overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-[0_24px_56px_-18px_rgba(24,23,21,0.34)] lg:block"
        >
          <div className="flex items-center justify-between border-b border-base-300 bg-[#FAF8F4] px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-base-content/65">
            <span>Print Detail</span>
            <span className="font-semibold text-primary">{zoomLevel}× Zoom</span>
          </div>
          <div className="relative aspect-square w-full overflow-hidden bg-white">
            <div
              className="absolute left-0 top-0"
              style={{
                width: `${zoomLevel * 100}%`,
                height: `${zoomLevel * 100}%`,
                transform: `translate3d(${shiftX}%, ${shiftY}%, 0)`,
              }}
            >
              <ShirtStage color={color} layers={layers} className="rounded-none" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
