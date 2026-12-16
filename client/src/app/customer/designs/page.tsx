import { PageHeader } from '@/components/ui/PageHeader';
import { MyDesigns } from '@/components/features/MyDesigns';

export const metadata = { title: 'My designs' };
export default function CustomerDesigns() {
  return (
    <>
      <PageHeader title="My designs" subtitle="Designs you saved in the studio." />
      <MyDesigns />
    </>
  );
}
