import { PageHeader } from '@/components/ui/PageHeader';
import { PasswordForm, ProfileForm } from '@/components/features/ProfileForms';

export const metadata = { title: 'Profile' };
export default function CustomerProfile() {
  return (
    <>
      <PageHeader title="Profile" subtitle="Your delivery details are used to pre-fill checkout." />
      <div className="space-y-6"><ProfileForm /><PasswordForm /></div>
    </>
  );
}
