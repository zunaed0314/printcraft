import { ClipboardList, LayoutDashboard, Palette, ShoppingCart, Star, User, Flag } from 'lucide-react';
import type { ReactNode } from 'react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { RequireRole } from '@/components/layout/RequireRole';

const NAV = [
  { href: '/customer', label: 'Overview', icon: <LayoutDashboard size={18} /> },
  { href: '/customer/orders', label: 'My orders', icon: <ClipboardList size={18} /> },
  { href: '/customer/designs', label: 'My designs', icon: <Palette size={18} /> },
  { href: '/cart', label: 'Cart', icon: <ShoppingCart size={18} /> },
  { href: '/customer/profile', label: 'Profile', icon: <User size={18} /> },
  { href: '/customer/report', label: 'Report a problem', icon: <Flag size={18} /> },
  { href: '/customer/rate', label: 'Rate us', icon: <Star size={18} /> },
];

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return (
    <RequireRole role="customer">
      <DashboardShell title="Customer" nav={NAV}>{children}</DashboardShell>
    </RequireRole>
  );
}
