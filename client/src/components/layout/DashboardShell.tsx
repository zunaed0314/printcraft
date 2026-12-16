'use client';
import { ArrowLeft, LogOut, Menu } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '@/hooks/useAuth';
import { Logo } from './Logo';

export interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
  badge?: number;
}

export function DashboardShell({
  title,
  nav,
  children,
}: {
  title: string;
  nav: NavItem[];
  children: ReactNode;
}) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const isActive = (href: string) =>
    href.split('/').length <= 2 ? pathname === href : pathname.startsWith(href);

  const closeDrawer = () => {
    const el = document.getElementById('dash-drawer') as HTMLInputElement | null;
    if (el) el.checked = false;
  };

  return (
    <div className="drawer lg:drawer-open">
      <input id="dash-drawer" type="checkbox" className="drawer-toggle" />

      <div className="drawer-content flex min-h-dvh flex-col bg-base-200">
        {/* Mobile workspace topbar */}
        <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-base-300 bg-base-200/95 px-4 backdrop-blur-sm lg:hidden">
          <div className="flex items-center gap-3">
            <label
              htmlFor="dash-drawer"
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-[6px] border border-base-300 bg-base-100"
              aria-label="Open navigation"
            >
              <Menu size={18} />
            </label>
            <Logo compact />
            <span className="font-mono text-[11px] uppercase tracking-widest text-base-content/55">
              {title}
            </span>
          </div>
          <Link href="/" className="text-xs font-medium text-base-content/65 hover:text-base-content">
            Storefront
          </Link>
        </div>

        <main className="rise mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 md:px-10 md:py-9">
          {children}
        </main>
      </div>

      <div className="drawer-side z-40">
        <label htmlFor="dash-drawer" className="drawer-overlay" aria-label="Close navigation" />
        <aside className="flex min-h-full w-64 flex-col border-r border-base-300 bg-[#F0EDE6]">
          <div className="border-b border-base-300 px-5 py-5">
            <Logo />
            <div className="mt-4 flex items-center gap-2.5">
              {user?.image ? (
                <img
                  src={user.image}
                  alt={user.name || user.username}
                  className="size-8 rounded-full border border-base-300 object-cover"
                />
              ) : (
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-neutral text-xs font-bold uppercase text-neutral-content">
                  {(user?.seller?.companyName || user?.name || user?.username || 'U')[0]}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold leading-tight text-base-content">
                  {user?.seller?.companyName ?? user?.name ?? user?.username}
                </p>
                <p className="mt-0.5 font-mono text-[10px] uppercase tracking-widest text-base-content/50">
                  {title}
                </p>
              </div>
            </div>
          </div>

          <nav className="flex-1 space-y-0.5 p-3" aria-label={`${title} navigation`}>
            {nav.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={closeDrawer}
                  className={`relative flex items-center gap-2.5 rounded-[6px] px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-base-100 text-base-content shadow-[0_1px_2px_rgba(24,23,21,0.06)]'
                      : 'text-base-content/70 hover:bg-base-100/60 hover:text-base-content'
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-1.5 left-0 w-[3px] rounded-r bg-primary"
                    />
                  )}
                  <span className={active ? 'text-primary' : 'text-base-content/55'}>
                    {item.icon}
                  </span>
                  <span className="flex-1 truncate">{item.label}</span>
                  {!!item.badge && (
                    <span className="rounded bg-primary/12 px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-primary">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="space-y-1 border-t border-base-300 p-3">
            <Link
              href="/"
              onClick={closeDrawer}
              className="flex items-center gap-2 rounded-[6px] px-3 py-2 text-sm font-medium text-base-content/70 transition hover:bg-base-100/70 hover:text-base-content"
            >
              <ArrowLeft size={15} /> Back to storefront
            </Link>
            <button
              type="button"
              className="flex w-full items-center gap-2 rounded-[6px] px-3 py-2 text-sm font-medium text-error transition hover:bg-error/10"
              onClick={async () => {
                await logout();
                toast.success('Signed out');
                router.push('/');
                router.refresh();
              }}
            >
              <LogOut size={15} /> Sign out
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
