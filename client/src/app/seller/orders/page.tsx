import { PageHeader } from '@/components/ui/PageHeader';
import { OrdersView } from '@/components/features/OrdersView';

export const metadata = { title: 'Orders' };
export default function SellerOrders() {
  return (
    <>
      <PageHeader title="Orders" subtitle="Confirm new orders, mark them delivered, or cancel with a reason." />
      <OrdersView role="seller" />
    </>
  );
}
