'use client';
import { LayoutDashboard, LogOut, Menu, ShoppingBag, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '@/hooks/useAuth';
import { useCart } from '@/hooks/useCart';
import { homeFor } from '@/lib/routes';
import { Logo } from './Logo';

const NAV_LINKS = [
  { href: '/shops', label: 'Shops' },
  { href: '/design', label: 'Design Studio' },
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/help', label: 'Help' },
];

export function Navbar() {
  const { user, isLoading, logout } = useAuth();
  const { data: cart } = useCart();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const onLogout = async () => {
    await logout();
    toast.success('Signed out');
    router.push('/');
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-base-300 bg-base-200/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Logo />

          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
            {NAV_LINKS.map((link) => {
              const active =
                link.href !== '/#how-it-works' &&
                (pathname === link.href || pathname.startsWith(`${link.href}/`));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? 'text-base-content'
                      : 'text-base-content/65 hover:text-base-content'
                  }`}
                >
                  {link.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-3 -bottom-[13px] h-[2px] bg-primary"
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {user?.role === 'customer' && (
            <Link
              href="/cart"
              className="relative inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-base-300 bg-base-100 px-3 text-sm font-medium text-base-content transition hover:border-base-content/30"
              aria-label={`Cart (${cart?.count ?? 0} items)`}
            >
              <ShoppingBag size={16} />
              <span className="hidden sm:inline">Bag</span>
              <span className="font-mono text-xs font-semibold tabular-nums text-primary">
                {cart?.count ?? 0}
              </span>
            </Link>
          )}

          {isLoading ? (
            <span className="skeleton h-9 w-24 rounded-[6px]" />
          ) : user ? (
            <div className="dropdown dropdown-end">
              <button
                tabIndex={0}
                className="inline-flex h-9 items-center gap-2 rounded-[6px] border border-base-300 bg-base-100 px-2.5 text-sm font-medium transition hover:border-base-content/30"
              >
                {user.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.image}
                    alt={user.name || user.username}
                    className="size-6 rounded-full object-cover"
                  />
                ) : (
                  <span className="grid size-6 place-items-center rounded-full bg-neutral text-[11px] font-bold uppercase text-neutral-content">
                    {(user.name || user.username || 'U')[0]}
                  </span>
                )}
                <span className="hidden max-w-28 truncate sm:inline">{user.username}</span>
              </button>
              <ul
                tabIndex={0}
                className="menu dropdown-content z-50 mt-2 w-56 rounded-box border border-base-300 bg-base-100 p-1.5 shadow-lg"
              >
                <li className="pointer-events-none px-3 py-2">
                  <div className="block p-0">
                    <p className="truncate text-sm font-semibold text-base-content">
                      {user.name || user.username}
                    </p>
                    <p className="truncate font-mono text-[11px] uppercase tracking-wider text-base-content/50">
                      {user.role}
                    </p>
                  </div>
                </li>
                <li className="my-1 border-t border-base-300" />
                <li>
                  <Link href={homeFor(user.role)} className="text-sm font-medium">
                    <LayoutDashboard size={15} /> Dashboard
                  </Link>
                </li>
                <li>
                  <button onClick={onLogout} className="text-sm font-medium text-error">
                    <LogOut size={15} /> Sign out
                  </button>
                </li>
              </ul>
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link href="/login" className="btn btn-ghost btn-sm text-sm font-medium">
                Log in
              </Link>
              <Link href="/register" className="btn btn-neutral btn-sm px-4 text-sm">
                Create account
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="inline-flex size-9 items-center justify-center rounded-[6px] border border-base-300 bg-base-100 text-base-content md:hidden"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Deliberate mobile navigation sheet */}
      {mobileOpen && (
        <div className="border-t border-base-300 bg-base-100 px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-[6px] px-3 py-2.5 text-sm font-medium ${
                  pathname === link.href
                    ? 'bg-base-200 text-base-content'
                    : 'text-base-content/75 hover:bg-base-200'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {!isLoading && !user && (
            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-base-300 pt-4">
              <Link href="/login" className="btn btn-outline btn-sm">
                Log in
              </Link>
              <Link href="/register" className="btn btn-neutral btn-sm">
                Create account
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
