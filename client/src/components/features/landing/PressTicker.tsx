'use client';

const TICKER_ITEMS = [
  '200 GSM Combed Cotton',
  'Live Browser Print Studio',
  'Screen & DTG Ready',
  'Plain Tees From ৳200',
  'All 8 Divisions · Bangladesh',
  'Verified Local Print Shops',
  'Zero Setup Fees',
  'Cash On Delivery',
];

/**
 * Continuous editorial print-house specification ribbon below the hero.
 * Pauses smoothly on hover and respects prefers-reduced-motion.
 */
export function PressTicker() {
  // Duplicate the list so the horizontal CSS loop wraps seamlessly at -50%
  const items = [...TICKER_ITEMS, ...TICKER_ITEMS];

  return (
    <div
      className="marquee-wrap relative overflow-hidden border-b border-base-300 bg-neutral py-3 text-neutral-content"
      aria-label="PrintCraft highlights"
    >
      <div className="marquee-track items-center">
        {items.map((text, index) => (
          <div
            key={`${text}-${index}`}
            className="flex shrink-0 items-center gap-6 pr-6 font-mono text-[11px] uppercase tracking-[0.16em] text-[#F6F4EF]/80"
          >
            <span>{text}</span>
            <span className="text-primary" aria-hidden="true">
              +
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
