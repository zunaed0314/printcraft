import { FileCheck2, ShieldCheck, Store } from 'lucide-react';
import { SellerRegisterForm } from '@/components/features/SellerRegisterForm';

export const metadata = { title: 'Apply to sell' };

export default function RegisterSellerPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="grid items-start gap-8 lg:grid-cols-12">
        <aside className="hidden rounded-box border border-base-300 bg-neutral p-7 text-neutral-content lg:col-span-4 lg:block">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#F09A84]">
            Print Shop Onboarding
          </p>
          <h2 className="mt-3 font-display text-2xl font-bold leading-snug text-[#F6F4EF]">
            Partner with PrintCraft
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#F6F4EF]/70">
            Every storefront on PrintCraft is manually reviewed to protect buyers and keep catalog
            quality high.
          </p>

          <ol className="mt-6 space-y-4 border-t border-[#F6F4EF]/15 pt-5 text-sm">
            <li className="flex items-start gap-3">
              <FileCheck2 size={16} className="mt-0.5 shrink-0 text-[#F09A84]" />
              <div>
                <p className="font-semibold text-[#F6F4EF]">Upload trade licence or ID</p>
                <p className="text-xs text-[#F6F4EF]/60">PNG, JPG, WebP or PDF under 4 MB.</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#F09A84]" />
              <div>
                <p className="font-semibold text-[#F6F4EF]">Manual admin verification</p>
                <p className="text-xs text-[#F6F4EF]/60">We verify details before opening your shop.</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <Store size={16} className="mt-0.5 shrink-0 text-[#F09A84]" />
              <div>
                <p className="font-semibold text-[#F6F4EF]">List &amp; fulfill orders</p>
                <p className="text-xs text-[#F6F4EF]/60">Manage sizes, colors, and deliveries in one workspace.</p>
              </div>
            </li>
          </ol>
        </aside>

        <div className="lg:col-span-8">
          <SellerRegisterForm />
        </div>
      </div>
    </div>
  );
}
