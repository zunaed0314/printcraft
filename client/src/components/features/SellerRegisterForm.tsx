'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { z } from 'zod';
import { Field } from '@/components/ui/Field';
import { ImagePicker } from '@/components/ui/ImagePicker';
import { api, errorMessage } from '@/lib/api';
import { applyServerErrors } from '@/lib/formErrors';
import {
  AREAS,
  addressField,
  areaField,
  emailField,
  passwordField,
  phoneField,
  usernameField,
} from '@/lib/validation';

const schema = z
  .object({
    username: usernameField,
    companyName: z.string().trim().min(2, 'Enter your company name').max(80),
    email: emailField,
    password: passwordField,
    confirm: z.string(),
    phone: phoneField,
    area: areaField,
    address: addressField,
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Passwords do not match' });
type Values = z.infer<typeof schema>;

export function SellerRegisterForm() {
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string>();
  const [done, setDone] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  const onSubmit = async (v: Values) => {
    if (!file) return setFileError('Upload your trade licence or ID document');
    const form = new FormData();
    (['username', 'companyName', 'email', 'password', 'phone', 'area', 'address'] as const).forEach(
      (k) => form.append(k, v[k]),
    );
    form.append('document', file);
    try {
      await api.upload('/account/register-seller', form);
      setDone(true);
    } catch (err) {
      if (!applyServerErrors(err, setError)) toast.error(errorMessage(err));
    }
  };

  if (done) {
    return (
      <div className="rounded-box border border-base-300 bg-base-100 p-8 text-center">
        <CheckCircle2 className="mx-auto text-success" size={44} />
        <h1 className="mt-3 font-display text-2xl font-bold">Application received</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-base-content/65">
          Our team will review your trade licence or ID document. You can sign in and start listing
          products as soon as your shop is approved.
        </p>
        <Link href="/" className="btn btn-neutral btn-sm mt-6 px-5">
          Back to storefront
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="rounded-box border border-base-300 bg-base-100 p-6 sm:p-8"
      noValidate
    >
      <h1 className="font-display text-2xl font-bold tracking-tight">Apply to sell on PrintCraft</h1>
      <p className="mt-1 text-sm text-base-content/60">
        Submit your print shop details for manual admin verification.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Field label="Username" required error={errors.username?.message}>
          <input className="input w-full" autoComplete="username" {...register('username')} />
        </Field>
        <Field label="Company / shop name" required error={errors.companyName?.message}>
          <input className="input w-full" autoComplete="organization" {...register('companyName')} />
        </Field>
        <Field label="Email" required error={errors.email?.message}>
          <input type="email" className="input w-full" autoComplete="email" {...register('email')} />
        </Field>
        <Field label="Phone" required error={errors.phone?.message}>
          <input className="input w-full" inputMode="tel" autoComplete="tel" {...register('phone')} />
        </Field>
        <Field
          label="Password"
          required
          error={errors.password?.message}
          hint="8+ characters with a letter and a number"
        >
          <input
            type="password"
            className="input w-full"
            autoComplete="new-password"
            {...register('password')}
          />
        </Field>
        <Field label="Confirm password" required error={errors.confirm?.message}>
          <input
            type="password"
            className="input w-full"
            autoComplete="new-password"
            {...register('confirm')}
          />
        </Field>
        <Field label="Division" required error={errors.area?.message}>
          <select className="select w-full" defaultValue="" {...register('area')}>
            <option value="" disabled>
              Select…
            </option>
            {AREAS.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </Field>
        <Field label="Shop address" required error={errors.address?.message}>
          <input className="input w-full" autoComplete="street-address" {...register('address')} />
        </Field>
        <div className="sm:col-span-2">
          <ImagePicker
            label="Trade licence / ID document *"
            accept="image/png,image/jpeg,image/webp,application/pdf"
            maxMb={4}
            error={fileError}
            onChange={(f) => {
              setFile(f);
              setFileError(undefined);
            }}
          />
        </div>
      </div>

      <button className="btn btn-primary mt-6 h-11 w-full text-sm" disabled={isSubmitting}>
        {isSubmitting && <span className="loading loading-spinner loading-sm" />} Submit application
      </button>

      <p className="mt-6 border-t border-base-300 pt-5 text-center text-sm text-base-content/60">
        Just want to buy or design?{' '}
        <Link className="font-medium text-base-content underline decoration-base-content/30 underline-offset-4 hover:text-primary" href="/register">
          Create a customer account
        </Link>
      </p>
    </form>
  );
}
