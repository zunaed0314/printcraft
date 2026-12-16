'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { LogOut, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { z } from 'zod';
import { Field } from '@/components/ui/Field';
import { useAuth } from '@/hooks/useAuth';
import { api, errorMessage } from '@/lib/api';
import { authClient, betterAuthErrorMessage } from '@/lib/auth-client';
import { applyServerErrors } from '@/lib/formErrors';
import {
  AREAS,
  addressField,
  emailField,
  nameField,
  passwordField,
  phoneField,
  usernameField,
} from '@/lib/validation';

const profileSchema = z.object({
  name: nameField,
  username: usernameField,
  email: emailField,
  companyName: z.string().trim().max(80).optional(),
  phone: z.union([phoneField, z.literal('')]).optional(),
  area: z.union([z.enum(AREAS), z.literal('')]).optional(),
  address: z.union([addressField, z.literal('')]).optional(),
});
type ProfileValues = z.infer<typeof profileSchema>;

export function ProfileForm() {
  const { user, refreshUser } = useAuth();
  const isSeller = user?.role === 'seller';

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileValues>({ resolver: zodResolver(profileSchema) });

  useEffect(() => {
    if (!user) return;
    reset({
      name: user.name || user.username,
      username: user.username,
      email: user.email,
      companyName: user.seller?.companyName ?? '',
      phone: user.phone ?? '',
      area: (user.area as ProfileValues['area']) ?? '',
      address: user.address ?? '',
    });
  }, [user, reset]);

  const onSubmit = async (values: ProfileValues) => {
    if (!user) return;

    try {
      const updateResult = await authClient.updateUser({
        name: values.name,
        username: values.username !== user.username ? values.username : undefined,
        phone: values.phone ?? '',
        area: values.area ?? '',
        address: values.address ?? '',
      });

      if (updateResult.error) {
        throw new Error(betterAuthErrorMessage(updateResult.error, 'Could not update profile'));
      }

      if (values.email !== user.email) {
        const emailResult = await authClient.changeEmail({ newEmail: values.email });
        if (emailResult.error) {
          throw new Error(betterAuthErrorMessage(emailResult.error, 'Could not update email'));
        }
      }

      if (isSeller && values.companyName && values.companyName !== user.seller?.companyName) {
        await api.patch('/account/seller-profile', { companyName: values.companyName });
      }

      await refreshUser();
      toast.success('Profile updated');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const providers = user?.providers ?? [];

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="rounded-box border border-base-300 bg-base-100 p-6"
      noValidate
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-base-300 pb-4">
        <div className="flex items-center gap-3.5">
          {user?.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.image}
              alt={user.name || user.username}
              className="size-11 rounded-full border border-base-300 object-cover"
            />
          ) : (
            <span className="grid size-11 place-items-center rounded-full bg-neutral font-display text-base font-bold uppercase text-neutral-content">
              {(user?.name || user?.username || 'U')[0]}
            </span>
          )}
          <div>
            <h2 className="font-display text-lg font-bold">Account details</h2>
            <p className="text-xs text-base-content/55">
              Used for login, shop identity, and default delivery info
            </p>
          </div>
        </div>

        {providers.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {providers.map((provider) => (
              <span
                key={provider}
                className="inline-flex items-center gap-1 rounded border border-base-300 bg-base-200 px-2 py-0.5 font-mono text-[11px] capitalize text-base-content/75"
              >
                <ShieldCheck size={12} className="text-success" />
                {provider === 'credential' ? 'Password' : provider}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" error={errors.name?.message}>
          <input className="input w-full" {...register('name')} />
        </Field>
        <Field label="Username" error={errors.username?.message}>
          <input className="input w-full" {...register('username')} />
        </Field>
        <Field label="Email" error={errors.email?.message}>
          <input type="email" className="input w-full" {...register('email')} />
        </Field>
        {isSeller && (
          <Field label="Company / shop name" error={errors.companyName?.message}>
            <input className="input w-full" {...register('companyName')} />
          </Field>
        )}
        <Field label="Phone" error={errors.phone?.message}>
          <input className="input w-full" inputMode="tel" {...register('phone')} />
        </Field>
        <Field label="Division" error={errors.area?.message}>
          <select className="select w-full" {...register('area')}>
            <option value="">Select…</option>
            {AREAS.map((area) => (
              <option key={area}>{area}</option>
            ))}
          </select>
        </Field>
        <div className="sm:col-span-2">
          <Field label="Delivery address" error={errors.address?.message}>
            <textarea className="textarea w-full" rows={2} {...register('address')} />
          </Field>
        </div>
      </div>

      <button className="btn btn-primary btn-sm mt-5 h-10 px-5" disabled={isSubmitting || !isDirty}>
        {isSubmitting && <span className="loading loading-spinner loading-xs" />} Save changes
      </button>
    </form>
  );
}

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: passwordField,
    confirm: z.string(),
  })
  .refine((values) => values.newPassword === values.confirm, {
    path: ['confirm'],
    message: 'Passwords do not match',
  });
type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

const setPasswordSchema = z
  .object({
    newPassword: passwordField,
    confirm: z.string(),
  })
  .refine((values) => values.newPassword === values.confirm, {
    path: ['confirm'],
    message: 'Passwords do not match',
  });
type SetPasswordValues = z.infer<typeof setPasswordSchema>;

export function PasswordForm() {
  const { user, refreshUser, logoutOtherDevices } = useAuth();
  const [revokingOthers, setRevokingOthers] = useState(false);

  const changeForm = useForm<ChangePasswordValues>({ resolver: zodResolver(changePasswordSchema) });
  const setForm = useForm<SetPasswordValues>({ resolver: zodResolver(setPasswordSchema) });

  const hasPassword = user?.hasPassword ?? true;

  const onChangePassword = async (values: ChangePasswordValues) => {
    try {
      const result = await authClient.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
        revokeOtherSessions: true,
      });

      if (result.error) {
        throw new Error(
          betterAuthErrorMessage(result.error, 'Your current password is incorrect'),
        );
      }

      toast.success('Password changed. Other devices were signed out.');
      changeForm.reset();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const onSetInitialPassword = async (values: SetPasswordValues) => {
    try {
      await api.post('/account/set-password', { newPassword: values.newPassword });
      await refreshUser();
      toast.success('Password added! You can now sign in with Google or with your password.');
      setForm.reset();
    } catch (err) {
      if (!applyServerErrors(err, setForm.setError)) {
        toast.error(errorMessage(err));
      }
    }
  };

  const onSignOutOtherDevices = async () => {
    setRevokingOthers(true);
    try {
      await logoutOtherDevices();
      toast.success('Signed out of all other devices.');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setRevokingOthers(false);
    }
  };

  return (
    <div className="space-y-6">
      {hasPassword ? (
        <form
          onSubmit={changeForm.handleSubmit(onChangePassword)}
          className="rounded-box border border-base-300 bg-base-100 p-6"
          noValidate
        >
          <h2 className="mb-4 font-display text-lg font-bold">Change password</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field
              label="Current password"
              error={changeForm.formState.errors.currentPassword?.message}
            >
              <input
                type="password"
                autoComplete="current-password"
                className="input w-full"
                {...changeForm.register('currentPassword')}
              />
            </Field>
            <Field label="New password" error={changeForm.formState.errors.newPassword?.message}>
              <input
                type="password"
                autoComplete="new-password"
                className="input w-full"
                {...changeForm.register('newPassword')}
              />
            </Field>
            <Field label="Confirm new password" error={changeForm.formState.errors.confirm?.message}>
              <input
                type="password"
                autoComplete="new-password"
                className="input w-full"
                {...changeForm.register('confirm')}
              />
            </Field>
          </div>
          <button
            className="btn btn-outline btn-sm mt-5 h-10 px-5"
            disabled={changeForm.formState.isSubmitting}
          >
            {changeForm.formState.isSubmitting && (
              <span className="loading loading-spinner loading-xs" />
            )}
            Update password
          </button>
        </form>
      ) : (
        <form
          onSubmit={setForm.handleSubmit(onSetInitialPassword)}
          className="rounded-box border border-base-300 bg-base-100 p-6"
          noValidate
        >
          <h2 className="font-display text-lg font-bold">Set a password</h2>
          <p className="mb-4 mt-1 text-sm text-base-content/60">
            You signed up with Google. Add a password if you would also like to sign in with your
            username or email.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="New password"
              hint="8+ characters with a letter and a number"
              error={setForm.formState.errors.newPassword?.message}
            >
              <input
                type="password"
                autoComplete="new-password"
                className="input w-full"
                {...setForm.register('newPassword')}
              />
            </Field>
            <Field label="Confirm password" error={setForm.formState.errors.confirm?.message}>
              <input
                type="password"
                autoComplete="new-password"
                className="input w-full"
                {...setForm.register('confirm')}
              />
            </Field>
          </div>
          <button className="btn btn-outline btn-sm mt-5 h-10 px-5" disabled={setForm.formState.isSubmitting}>
            {setForm.formState.isSubmitting && (
              <span className="loading loading-spinner loading-xs" />
            )}
            Set password
          </button>
        </form>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-box border border-base-300 bg-base-100 p-6">
        <div>
          <h3 className="font-display text-base font-bold">Active sessions</h3>
          <p className="mt-0.5 text-sm text-base-content/60">
            Sign out of every other browser or phone where your account is logged in.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-outline btn-sm h-9 gap-2 px-4"
          onClick={onSignOutOtherDevices}
          disabled={revokingOthers}
        >
          {revokingOthers ? (
            <span className="loading loading-spinner loading-xs" />
          ) : (
            <LogOut size={14} />
          )}
          Sign out other devices
        </button>
      </div>
    </div>
  );
}
