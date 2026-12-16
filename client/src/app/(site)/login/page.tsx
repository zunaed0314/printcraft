import { Suspense } from 'react';
import { LoginForm } from '@/components/features/LoginForm';

export const metadata = { title: 'Sign in' };

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="grid items-stretch gap-8 lg:grid-cols-12">
        {/* Editorial Studio Context Panel (desktop) */}
        <aside className="hidden flex-col justify-between rounded-box border border-base-300 bg-[#EFECE5] p-8 lg:col-span-5 lg:flex">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-base-content/55">
              PrintCraft Account
            </p>
            <h2 className="mt-3 font-display text-2xl font-bold leading-snug text-base-content">
              Pick up where you left off.
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-base-content/65">
              Access saved T-shirt drafts, track pending deliveries, or manage your verified print
              shop catalog from one account.
            </p>
          </div>

          <div className="mt-8 overflow-hidden rounded-[6px] border border-base-300 bg-[#E6E1D6] p-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/sample-1.png"
              alt="Custom printed charcoal T-shirt"
              className="mx-auto aspect-square w-48 object-contain"
            />
          </div>

          <p className="mt-6 font-mono text-[11px] text-base-content/50">
            Customers · Verified Sellers · Print Studio
          </p>
        </aside>

        <div className="lg:col-span-7">
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
