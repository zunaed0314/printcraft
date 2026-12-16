import { PageHeader } from '@/components/ui/PageHeader';
import { ProductForm } from '@/components/features/ProductForm';

export const metadata = { title: 'Edit product' };
export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <>
      <PageHeader title="Edit product" />
      <ProductForm productId={id} />
    </>
  );
}
