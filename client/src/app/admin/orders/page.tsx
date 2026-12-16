import { PageHeader } from '@/components/ui/PageHeader';
import { OrdersView } from '@/components/features/OrdersView';
export const metadata = { title: 'All orders' };
export default function AdminOrders() {
  return (<><PageHeader title="All orders" /><OrdersView role="admin" /></>);
}
