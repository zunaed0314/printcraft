import { Check } from 'lucide-react';
import { RegisterForm } from '@/components/features/RegisterForm';

export const metadata = { title: 'Create an account' };

export default function RegisterPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="grid items-start gap-8 lg:grid-cols-12">
        <aside className="hidden rounded-box border border-base-300 bg-[#EFECE5] p-7 lg:col-span-4 lg:block">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-base-content/55">
            Customer Account
          </p>
          <h2 className="mt-3 font-display text-2xl font-bold leading-snug">
            Everything ready for your first print.
          </h2>
          <ul className="mt-6 space-y-3 border-t border-base-300 pt-5 text-sm text-base-content/75">
            <li className="flex items-start gap-2.5">
              <Check size={15} className="mt-0.5 shrink-0 text-primary" />
              <span>Save custom studio designs and reorder anytime</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Check size={15} className="mt-0.5 shrink-0 text-primary" />
              <span>Shop verified print houses across 8 divisions</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Check size={15} className="mt-0.5 shrink-0 text-primary" />
              <span>Cash on delivery with real-time order updates</span>
            </li>
          </ul>
        </aside>

        <div className="lg:col-span-8">
          <RegisterForm />
        </div>
      </div>
    </div>
  );
}
