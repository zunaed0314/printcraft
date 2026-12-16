import { PageHeader } from '@/components/ui/PageHeader';
import { OrdersView } from '@/components/features/OrdersView';
export const metadata = { title: 'Custom orders' };
export default function AdminCustomOrders() {
  return (<><PageHeader title="Custom design orders" subtitle="Confirm designs, then mark them delivered." /><OrdersView role="admin" kind="custom" /></>);
}
