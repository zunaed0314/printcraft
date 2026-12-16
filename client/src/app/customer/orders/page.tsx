import { PageHeader } from '@/components/ui/PageHeader';
import { OrdersView } from '@/components/features/OrdersView';

export const metadata = { title: 'My orders' };
export default function CustomerOrders() {
  return (
    <>
      <PageHeader title="My orders" subtitle="Track everything you have ordered. You can cancel while an order is pending." />
      <OrdersView role="customer" />
    </>
  );
}
