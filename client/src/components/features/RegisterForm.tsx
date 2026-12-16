'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { z } from 'zod';
import { Field } from '@/components/ui/Field';
import { useAuth } from '@/hooks/useAuth';
import { errorMessage } from '@/lib/api';
import {
  AREAS,
  emailField,
  nameField,
  passwordField,
  phoneField,
  usernameField,
} from '@/lib/validation';
import { GoogleAuthButton } from './GoogleAuthButton';

const registerFormSchema = z
  .object({
    name: z.union([nameField, z.literal('')]).optional(),
    username: usernameField,
    email: emailField,
    password: passwordField,
    confirm: z.string(),
    phone: z.union([phoneField, z.literal('')]).optional(),
    area: z.union([z.enum(AREAS), z.literal('')]).optional(),
    address: z.string().trim().max(200).optional(),
  })
  .refine((values) => values.password === values.confirm, {
    path: ['confirm'],
    message: 'Passwords do not match',
  });

type RegisterFormValues = z.infer<typeof registerFormSchema>;

export function RegisterForm() {
  const { signUpCustomer } = useAuth();
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({ resolver: zodResolver(registerFormSchema) });

  const onSubmit = async (values: RegisterFormValues) => {
    try {
      await signUpCustomer({
        name: values.name || undefined,
        username: values.username,
        email: values.email,
        password: values.password,
        phone: values.phone || undefined,
        area: values.area || undefined,
        address: values.address || undefined,
      });
      toast.success('Account created!');
      router.replace('/customer');
      router.refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div className="rounded-box border border-base-300 bg-base-100 p-6 sm:p-8">
      <h1 className="font-display text-2xl font-bold tracking-tight">Create your account</h1>
      <p className="mt-1 text-sm text-base-content/60">
        Phone and address are optional now, though required when you check out.
      </p>

      <div className="mt-6">
        <GoogleAuthButton label="Sign up with Google" />
      </div>

      <div className="my-6 flex items-center gap-3">
        <span className="h-px flex-1 bg-base-300" />
        <span className="font-mono text-[10px] uppercase tracking-widest text-base-content/45">
          or with email
        </span>
        <span className="h-px flex-1 bg-base-300" />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" error={errors.name?.message}>
            <input className="input w-full" autoComplete="name" placeholder="Optional" {...register('name')} />
          </Field>
          <Field label="Username" required error={errors.username?.message}>
            <input className="input w-full" autoComplete="username" {...register('username')} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Email" required error={errors.email?.message}>
              <input type="email" className="input w-full" autoComplete="email" {...register('email')} />
            </Field>
          </div>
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
          <Field label="Phone" error={errors.phone?.message}>
            <input className="input w-full" inputMode="tel" autoComplete="tel" {...register('phone')} />
          </Field>
          <Field label="Division" error={errors.area?.message}>
            <select className="select w-full" defaultValue="" {...register('area')}>
              <option value="">Select…</option>
              {AREAS.map((area) => (
                <option key={area}>{area}</option>
              ))}
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Address" error={errors.address?.message}>
              <textarea
                className="textarea w-full"
                rows={2}
                autoComplete="street-address"
                {...register('address')}
              />
            </Field>
          </div>
        </div>

        <button className="btn btn-primary mt-6 h-11 w-full text-sm" disabled={isSubmitting}>
          {isSubmitting && <span className="loading loading-spinner loading-sm" />} Create account
        </button>
      </form>

      <p className="mt-6 border-t border-base-300 pt-5 text-center text-sm text-base-content/60">
        Already have an account?{' '}
        <Link className="font-medium text-base-content underline decoration-base-content/30 underline-offset-4 hover:text-primary" href="/login">
          Sign in
        </Link>
      </p>
    </div>
  );
}
