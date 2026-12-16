import type { ReactNode } from 'react';

type StatTone = 'primary' | 'secondary' | 'accent' | 'warning' | 'error';

const INDICATOR_COLOR: Record<StatTone, string> = {
  primary: 'bg-primary',
  secondary: 'bg-secondary',
  accent: 'bg-success',
  warning: 'bg-warning',
  error: 'bg-error',
};

export function StatCard({
  label,
  value,
  icon,
  hint,
  tone = 'primary',
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  hint?: string;
  tone?: StatTone;
}) {
  return (
    <div className="rounded-box border border-base-300 bg-base-100 p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-wider text-base-content/55">
          <span className={`size-1.5 rounded-full ${INDICATOR_COLOR[tone]}`} aria-hidden="true" />
          {label}
        </span>
        {icon && <span className="text-base-content/35 [&>svg]:size-4">{icon}</span>}
      </div>
      <p className="mt-3 truncate font-display text-[1.75rem] font-bold leading-none tabular-nums text-base-content">
        {value}
      </p>
      {hint && <p className="mt-2 text-xs text-base-content/55">{hint}</p>}
    </div>
  );
}
