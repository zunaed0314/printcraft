import { PageHeader } from '@/components/ui/PageHeader';
import { AdminReports } from '@/components/features/AdminReports';
export const metadata = { title: 'Reports' };
export default function AdminReportsPage() {
  return (<><PageHeader title="Reports" subtitle="Problems reported by customers and sellers." /><AdminReports /></>);
}
