'use client';

import { ArrowRight, Check, MapPin, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { ScrollReveal } from './ScrollReveal';

const STUDIO_SWATCHES = [
  { label: 'Charcoal', hex: '#2c2c30', price: '৳200 base' },
  { label: 'Chalk', hex: '#f4f2ec', price: '৳200 base' },
  { label: 'Vermilion', hex: '#c84326', price: '৳250 base' },
  { label: 'Indigo', hex: '#274659', price: '৳250 base' },
  { label: 'Forest', hex: '#1f6e4a', price: '৳250 base' },
];

const DIVISIONS = [
  { name: 'Dhaka', tag: 'Same-week press & courier' },
  { name: 'Chattagram', tag: 'Port-city print houses' },
  { name: 'Sylhet', tag: 'Independent local makers' },
  { name: 'Rajshahi', tag: 'Nationwide COD dispatch' },
];

/**
 * Interactive two-column product showcase ("Design Studio" & "Verified Print Shops").
 * Each panel includes a lightweight, tactile micro-preview so visitors can experience
 * both workflows directly on the landing page.
 */
export function ModeShowcaseCards() {
  const [selectedSwatch, setSelectedSwatch] = useState(STUDIO_SWATCHES[0]);
  const [selectedDivision, setSelectedDivision] = useState(DIVISIONS[0]);

  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-2">
      {/* Mode 1: Design Studio */}
      <ScrollReveal delay={40}>
        <div className="group flex h-full flex-col justify-between rounded-box border border-base-300 bg-base-100 p-7 transition duration-300 hover:-translate-y-1 hover:border-base-content/25 hover:shadow-[0_20px_45px_-28px_rgba(24,23,21,0.22)] sm:p-8">
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-xs font-semibold text-primary">
                01 / DESIGN STUDIO
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-base-content/50">
                <SlidersHorizontal size={11} />
                Browser Canvas
              </span>
            </div>

            <h3 className="mt-3 font-display text-2xl font-bold text-base-content">
              Compose a custom shirt right in your browser
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-base-content/70">
              Choose from cotton colors, pick sizes from S to 3XL, place stock artwork or upload
              your own PNG/JPG graphics, and adjust scale and rotation live on the garment.
            </p>

            {/* Interactive Mini Dye Swatch Preview Strip */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-base-300 bg-base-200/80 px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                {STUDIO_SWATCHES.map((swatch) => {
                  const active = swatch.label === selectedSwatch.label;
                  return (
                    <button
                      key={swatch.label}
                      type="button"
                      onClick={() => setSelectedSwatch(swatch)}
                      aria-label={`Preview ${swatch.label}`}
                      className={`size-5 rounded-full border transition-transform ${
                        active
                          ? 'scale-115 border-primary ring-2 ring-primary/30'
                          : 'border-base-content/25 hover:scale-110'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  );
                })}
              </div>
              <div className="flex items-center gap-2 font-mono text-[11px] text-base-content/75">
                <span
                  className="inline-block size-2 rounded-full transition-colors duration-300"
                  style={{ backgroundColor: selectedSwatch.hex }}
                />
                <span className="font-semibold text-base-content">{selectedSwatch.label}</span>
                <span className="text-base-content/45">·</span>
                <span className="tabular-nums">{selectedSwatch.price}</span>
              </div>
            </div>

            <ul className="mt-6 space-y-2.5 border-t border-base-300 pt-5 text-sm text-base-content/80">
              <li className="flex items-start gap-2.5">
                <Check size={16} className="mt-0.5 shrink-0 text-primary" />
                <span>Live itemized pricing — base tee plus a transparent per-graphic fee</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check size={16} className="mt-0.5 shrink-0 text-primary" />
                <span>Save drafts to your account and revisit or reorder anytime</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check size={16} className="mt-0.5 shrink-0 text-primary" />
                <span>Every ordered design is snapshotted so later edits never alter a print job</span>
              </li>
            </ul>
          </div>

          <div className="mt-8 pt-2">
            <Link href="/design" className="btn btn-primary btn-sm h-10 px-5 text-sm">
              Open Design Studio
              <ArrowRight
                size={15}
                className="transition-transform duration-200 group-hover:translate-x-1"
              />
            </Link>
          </div>
        </div>
      </ScrollReveal>

      {/* Mode 2: Verified Print Shops */}
      <ScrollReveal delay={140}>
        <div className="group flex h-full flex-col justify-between rounded-box border border-base-300 bg-[#EFECE5] p-7 transition duration-300 hover:-translate-y-1 hover:border-base-content/25 hover:shadow-[0_20px_45px_-28px_rgba(24,23,21,0.22)] sm:p-8">
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-xs font-semibold text-secondary">
                02 / VERIFIED PRINT SHOPS
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-base-content/55">
                <ShieldCheck size={12} className="text-secondary" />
                ID-Vetted Sellers
              </span>
            </div>

            <h3 className="mt-3 font-display text-2xl font-bold text-base-content">
              Explore catalogs from vetted local print houses
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-base-content/70">
              Every seller submits a trade licence or ID before their storefront goes live. Filter
              by division, size, and budget, and check out across multiple shops in one step.
            </p>

            {/* Interactive Division Filter Preview Strip */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-base-300 bg-base-100/80 px-3.5 py-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {DIVISIONS.map((div) => {
                  const active = div.name === selectedDivision.name;
                  return (
                    <button
                      key={div.name}
                      type="button"
                      onClick={() => setSelectedDivision(div)}
                      className={`rounded-[4px] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider transition ${
                        active
                          ? 'bg-secondary text-secondary-content'
                          : 'bg-base-200 text-base-content/65 hover:text-base-content'
                      }`}
                    >
                      {div.name}
                    </button>
                  );
                })}
              </div>
              <span className="inline-flex items-center gap-1 font-mono text-[10px] text-base-content/65">
                <MapPin size={11} className="text-secondary" />
                {selectedDivision.tag}
              </span>
            </div>

            <ul className="mt-6 space-y-2.5 border-t border-base-300 pt-5 text-sm text-base-content/80">
              <li className="flex items-start gap-2.5">
                <Check size={16} className="mt-0.5 shrink-0 text-secondary" />
                <span>Manually reviewed storefronts across Dhaka, Chattagram, Sylhet &amp; more</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check size={16} className="mt-0.5 shrink-0 text-secondary" />
                <span>Live cart stock &amp; pricing checks before every checkout</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check size={16} className="mt-0.5 shrink-0 text-secondary" />
                <span>Full order timeline from pending to confirmed to delivered</span>
              </li>
            </ul>
          </div>

          <div className="mt-8 pt-2">
            <Link href="/shops" className="btn btn-neutral btn-sm h-10 px-5 text-sm">
              Browse Verified Shops
              <ArrowRight
                size={15}
                className="transition-transform duration-200 group-hover:translate-x-1"
              />
            </Link>
          </div>
        </div>
      </ScrollReveal>
    </div>
  );
}
