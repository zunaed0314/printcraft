import { PageHeader } from '@/components/ui/PageHeader';
import { AdminUsers } from '@/components/features/AdminUsers';
export const metadata = { title: 'Users' };
export default function AdminUsersPage() {
  return (<><PageHeader title="Users" subtitle="Customers and approved sellers." /><AdminUsers /></>);
}
