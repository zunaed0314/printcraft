export function Spinner({ className = '' }: { className?: string }) {
  return <span className={`loading loading-spinner ${className}`} role="status" aria-label="Loading" />;
}

export function PageSpinner() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <Spinner className="loading-lg text-primary" />
    </div>
  );
}
