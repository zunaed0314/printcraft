import { PageHeader } from '@/components/ui/PageHeader';
import { ProductForm } from '@/components/features/ProductForm';

export const metadata = { title: 'Add product' };
export default function NewProduct() {
  return (
    <>
      <PageHeader title="Add a product" />
      <ProductForm />
    </>
  );
}
