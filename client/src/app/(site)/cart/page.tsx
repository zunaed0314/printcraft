import { CartView } from '@/components/features/CartView';

export const metadata = { title: 'Your cart' };

export default function CartPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <CartView />
    </div>
  );
}
