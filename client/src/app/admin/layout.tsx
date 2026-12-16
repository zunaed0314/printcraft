import { ClipboardList, Flag, LayoutDashboard, Palette, Star, UserCheck, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import { AdminShell } from '@/components/features/AdminShell';
import { RequireRole } from '@/components/layout/RequireRole';

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <RequireRole role="admin">
      <AdminShell
        nav={[
          { href: '/admin', label: 'Overview', icon: <LayoutDashboard size={18} />, key: 'overview' },
          { href: '/admin/seller-requests', label: 'Seller requests', icon: <UserCheck size={18} />, key: 'requests' },
          { href: '/admin/custom-orders', label: 'Custom orders', icon: <Palette size={18} />, key: 'custom' },
          { href: '/admin/orders', label: 'All orders', icon: <ClipboardList size={18} />, key: 'orders' },
          { href: '/admin/users', label: 'Users', icon: <Users size={18} />, key: 'users' },
          { href: '/admin/reports', label: 'Reports', icon: <Flag size={18} />, key: 'reports' },
          { href: '/admin/ratings', label: 'Ratings', icon: <Star size={18} />, key: 'ratings' },
        ]}
      >
        {children}
      </AdminShell>
    </RequireRole>
  );
}
