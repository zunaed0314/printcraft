import { PageHeader } from '@/components/ui/PageHeader';
import { PasswordForm, ProfileForm } from '@/components/features/ProfileForms';

export const metadata = { title: 'Profile' };
export default function SellerProfile() {
  return (
    <>
      <PageHeader title="Profile" />
      <div className="space-y-6"><ProfileForm /><PasswordForm /></div>
    </>
  );
}
