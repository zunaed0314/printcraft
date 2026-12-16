'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { z } from 'zod';
import { Field } from '@/components/ui/Field';
import { useAuth } from '@/hooks/useAuth';
import { errorMessage } from '@/lib/api';
import { homeFor, safeNextPath } from '@/lib/routes';
import { GoogleAuthButton } from './GoogleAuthButton';

const loginFormSchema = z.object({
  identifier: z.string().trim().min(3, 'Enter your username or email'),
  password: z.string().min(1, 'Enter your password'),
});
type LoginFormValues = z.infer<typeof loginFormSchema>;

export function LoginForm() {
  const { user, login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const oauthError = searchParams.get('error');
  const nextPath = safeNextPath(searchParams.get('next'));

  const [formError, setFormError] = useState<string | undefined>(
    oauthError ? 'Google sign-in could not be completed. Please try again.' : undefined,
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({ resolver: zodResolver(loginFormSchema) });

  useEffect(() => {
    if (user) {
      router.replace(nextPath ?? homeFor(user.role));
    }
  }, [user, router, nextPath]);

  const onSubmit = async (values: LoginFormValues) => {
    setFormError(undefined);
    try {
      const signedInUser = await login(values.identifier, values.password);
      toast.success(`Welcome back, ${signedInUser.name || signedInUser.username}!`);
      router.replace(nextPath ?? homeFor(signedInUser.role));
      router.refresh();
    } catch (err) {
      setFormError(errorMessage(err));
    }
  };

  return (
    <div className="h-full rounded-box border border-base-300 bg-base-100 p-6 sm:p-8">
      <h1 className="font-display text-2xl font-bold tracking-tight">Sign in to PrintCraft</h1>
      <p className="mt-1 text-sm text-base-content/60">
        Use Google or your username/email and password.
      </p>

      {formError && (
        <div
          role="alert"
          className="mt-5 rounded-[6px] border border-error/25 bg-error/6 px-3.5 py-2.5 text-sm font-medium text-error"
        >
          {formError}
        </div>
      )}

      <div className="mt-6">
        <GoogleAuthButton label="Continue with Google" nextPath={nextPath} />
      </div>

      <div className="my-6 flex items-center gap-3">
        <span className="h-px flex-1 bg-base-300" />
        <span className="font-mono text-[10px] uppercase tracking-widest text-base-content/45">
          or with password
        </span>
        <span className="h-px flex-1 bg-base-300" />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="space-y-4">
          <Field label="Username or email" error={errors.identifier?.message}>
            <input className="input w-full" autoComplete="username" {...register('identifier')} />
          </Field>
          <Field label="Password" error={errors.password?.message}>
            <input
              type="password"
              className="input w-full"
              autoComplete="current-password"
              {...register('password')}
            />
          </Field>
        </div>

        <button className="btn btn-primary mt-6 h-11 w-full text-sm" disabled={isSubmitting}>
          {isSubmitting && <span className="loading loading-spinner loading-sm" />} Sign in
        </button>
      </form>

      <p className="mt-6 border-t border-base-300 pt-5 text-center text-sm text-base-content/60">
        New to PrintCraft?{' '}
        <Link className="font-medium text-base-content underline decoration-base-content/30 underline-offset-4 hover:text-primary" href="/register">
          Create an account
        </Link>{' '}
        or{' '}
        <Link className="font-medium text-base-content underline decoration-base-content/30 underline-offset-4 hover:text-primary" href="/register-seller">
          apply to sell
        </Link>
      </p>
    </div>
  );
}
