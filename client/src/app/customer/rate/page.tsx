import { PageHeader } from '@/components/ui/PageHeader';
import { RateForm } from '@/components/features/RateForm';

export const metadata = { title: 'Rate PrintCraft' };
export default function CustomerRate() {
  return (
    <>
      <PageHeader title="Rate PrintCraft" subtitle="Your feedback helps us improve." />
      <RateForm />
    </>
  );
}
