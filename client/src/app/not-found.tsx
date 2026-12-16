import Link from 'next/link';
import { Logo } from '@/components/layout/Logo';

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center bg-base-200 px-4">
      <div className="w-full max-w-md rounded-box border border-base-300 bg-base-100 p-8 text-center">
        <div className="mb-6 flex justify-center">
          <Logo />
        </div>
        <p className="font-mono text-xs uppercase tracking-widest text-primary">Error 404</p>
        <h1 className="mt-2 font-display text-2xl font-bold">Page not found</h1>
        <p className="mt-2 text-sm text-base-content/65">
          The page you are looking for may have moved or the link is no longer valid.
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <Link href="/" className="btn btn-neutral btn-sm px-4">
            Back to storefront
          </Link>
          <Link href="/design" className="btn btn-outline btn-sm px-4">
            Open studio
          </Link>
        </div>
      </div>
    </div>
  );
}
