import { PageHeader } from '@/components/ui/PageHeader';
import { AdminRatings } from '@/components/features/AdminRatings';
export const metadata = { title: 'Ratings' };
export default function AdminRatingsPage() {
  return (<><PageHeader title="Ratings" subtitle="What people think of PrintCraft." /><AdminRatings /></>);
}
