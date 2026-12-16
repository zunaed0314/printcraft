import { PageHeader } from '@/components/ui/PageHeader';
import { SellerRequests } from '@/components/features/SellerRequests';
export const metadata = { title: 'Seller requests' };
export default function SellerRequestsPage() {
  return (<><PageHeader title="Seller requests" subtitle="Review the documents before approving a shop." /><SellerRequests /></>);
}
