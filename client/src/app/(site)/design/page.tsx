import { DesignStudio } from '@/components/features/designer/DesignStudio';

export const metadata = { title: 'Design Studio' };

export default function DesignPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
      <DesignStudio />
    </div>
  );
}
