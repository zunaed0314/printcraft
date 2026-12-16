import { ShopList } from '@/components/features/ShopList';

export const metadata = { title: 'Verified Print Shops' };

export default function ShopsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-12">
      <div className="border-b border-base-300 pb-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-base-content/50">
          Directory · Bangladesh
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Verified print shops
        </h1>
        <p className="mt-2 max-w-xl text-sm text-base-content/65">
          Every storefront listed here has passed manual business verification. Browse by division
          or search directly for a maker.
        </p>
      </div>
      <div className="mt-7">
        <ShopList />
      </div>
    </div>
  );
}
