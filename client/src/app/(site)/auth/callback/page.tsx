'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { PageSpinner } from '@/components/ui/Spinner';
import { useAuth } from '@/hooks/useAuth';
import { homeFor, safeNextPath } from '@/lib/routes';

function AuthCallbackContent() {
  const { refreshUser } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function completeSignIn() {
      try {
        const user = await refreshUser();
        if (cancelled) return;

        if (!user) {
          setErrorMessage('Google sign-in did not complete. Please try again.');
          return;
        }

        toast.success(`Welcome, ${user.name || user.username}!`);
        const nextPath = safeNextPath(searchParams.get('next'));
        router.replace(nextPath ?? homeFor(user.role));
      } catch {
        if (!cancelled) {
          setErrorMessage('Could not finish signing in with Google. Please try again.');
        }
      }
    }

    void completeSignIn();
    return () => {
      cancelled = true;
    };
  }, [refreshUser, router, searchParams]);

  if (errorMessage) {
    return (
      <div className="mx-auto my-16 max-w-md rounded-box border border-base-300 bg-base-100 p-6 text-center shadow-sm">
        <h1 className="text-xl font-bold">Sign-in incomplete</h1>
        <p className="mt-2 text-sm text-base-content/70">{errorMessage}</p>
        <Link href="/login" className="btn btn-primary mt-5">
          Back to login
        </Link>
      </div>
    );
  }

  return (
    <div className="py-20 text-center">
      <PageSpinner />
      <p className="mt-3 text-sm text-base-content/60">Finishing your Google sign-in…</p>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <AuthCallbackContent />
    </Suspense>
  );
}
