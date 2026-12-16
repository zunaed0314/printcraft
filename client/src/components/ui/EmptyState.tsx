import type { ReactNode } from 'react';

export function EmptyState({
  title,
  hint,
  action,
  icon,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-box border border-dashed border-base-300 bg-base-100/80 px-6 py-14 text-center">
      {icon && <div className="mb-1 text-base-content/35">{icon}</div>}
      <h3 className="font-display text-lg font-semibold text-base-content">{title}</h3>
      {hint && <p className="max-w-md text-sm text-base-content/60">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-box border border-error/25 bg-error/6 px-4 py-3.5 text-sm text-error"
    >
      <span className="font-medium">{message}</span>
      {onRetry && (
        <button className="btn btn-outline btn-xs border-error/30 text-error hover:bg-error/10" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
