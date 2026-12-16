import Link from 'next/link';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { SellerProducts } from '@/components/features/SellerProducts';

export const metadata = { title: 'Products' };
export default function SellerProductsPage() {
  return (
    <>
      <PageHeader title="Products" subtitle="Manage what your shop sells." actions={<Link href="/seller/products/new" className="btn btn-primary btn-sm"><Plus size={16} /> Add product</Link>} />
      <SellerProducts />
    </>
  );
}
