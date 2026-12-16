import { PageHeader } from '@/components/ui/PageHeader';
import { ReportsPanel } from '@/components/features/ReportsPanel';

export const metadata = { title: 'Report a problem' };
export default function CustomerReport() {
  return (
    <>
      <PageHeader title="Report a problem" subtitle="Tell the admin team what went wrong." />
      <ReportsPanel />
    </>
  );
}
