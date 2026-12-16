import { ClipboardList, Flag, LayoutDashboard, Package, User } from 'lucide-react';
import type { ReactNode } from 'react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { RequireRole } from '@/components/layout/RequireRole';

const NAV = [
  { href: '/seller', label: 'Overview', icon: <LayoutDashboard size={18} /> },
  { href: '/seller/products', label: 'Products', icon: <Package size={18} /> },
  { href: '/seller/orders', label: 'Orders', icon: <ClipboardList size={18} /> },
  { href: '/seller/profile', label: 'Profile', icon: <User size={18} /> },
  { href: '/seller/report', label: 'Report a problem', icon: <Flag size={18} /> },
];

export default function SellerLayout({ children }: { children: ReactNode }) {
  return (
    <RequireRole role="seller">
      <DashboardShell title="Seller" nav={NAV}>{children}</DashboardShell>
    </RequireRole>
  );
}
