import Link from 'next/link';
import { Logo } from './Logo';

export function Footer() {
  return (
    <footer className="border-t border-base-300 bg-base-100">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Logo />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-base-content/65">
              Custom T-shirt printing and curated local print shops across Bangladesh. Transparent
              per-graphic pricing, verified sellers, and cash on delivery.
            </p>
            <p className="mt-4 font-mono text-[11px] uppercase tracking-widest text-base-content/45">
              Dhaka · Chattagram · Sylhet · Rajshahi · Khulna · Barishal · Rangpur · Mymensingh
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            <div>
              <h4 className="font-mono text-[11px] font-medium uppercase tracking-widest text-base-content/50">
                Marketplace
              </h4>
              <ul className="mt-3 space-y-2 text-sm text-base-content/75">
                <li>
                  <Link className="transition hover:text-primary" href="/design">
                    Design Studio
                  </Link>
                </li>
                <li>
                  <Link className="transition hover:text-primary" href="/shops">
                    Verified Shops
                  </Link>
                </li>
                <li>
                  <Link className="transition hover:text-primary" href="/#how-it-works">
                    How it works
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-mono text-[11px] font-medium uppercase tracking-widest text-base-content/50">
                Accounts
              </h4>
              <ul className="mt-3 space-y-2 text-sm text-base-content/75">
                <li>
                  <Link className="transition hover:text-primary" href="/register">
                    Customer sign up
                  </Link>
                </li>
                <li>
                  <Link className="transition hover:text-primary" href="/register-seller">
                    Apply as a print shop
                  </Link>
                </li>
                <li>
                  <Link className="transition hover:text-primary" href="/login">
                    Sign in
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-mono text-[11px] font-medium uppercase tracking-widest text-base-content/50">
                Support
              </h4>
              <ul className="mt-3 space-y-2 text-sm text-base-content/75">
                <li>
                  <Link className="transition hover:text-primary" href="/help">
                    Help &amp; FAQ
                  </Link>
                </li>
                <li>
                  <Link className="transition hover:text-primary" href="/customer/orders">
                    Track orders
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-base-300 pt-6 text-xs text-base-content/50 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} PrintCraft. Built for creators and local print houses.</p>
          <p className="font-mono text-[11px] uppercase tracking-wider">Cash on delivery · BDT (৳)</p>
        </div>
      </div>
    </footer>
  );
}
