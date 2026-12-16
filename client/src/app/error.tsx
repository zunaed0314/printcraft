'use client';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="grid min-h-dvh place-items-center bg-base-200 px-4">
      <div className="w-full max-w-md rounded-box border border-base-300 bg-base-100 p-8 text-center">
        <p className="font-mono text-xs uppercase tracking-widest text-error">Unexpected error</p>
        <h1 className="mt-2 font-display text-2xl font-bold">Something went wrong</h1>
        <p className="mt-2 text-sm text-base-content/65">
          We hit an unexpected issue loading this view. Please try again.
        </p>
        <button className="btn btn-neutral btn-sm mt-6 px-5" onClick={reset}>
          Try again
        </button>
      </div>
    </div>
  );
}
