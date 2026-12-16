import { ShopProducts } from '@/components/features/ShopProducts';

export const metadata = { title: 'Shop' };

export default async function ShopPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <ShopProducts sellerId={id} />
    </div>
  );
}
