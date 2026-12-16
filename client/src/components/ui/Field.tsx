import type { ReactNode } from 'react';

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  required?: boolean;
}

export function Field({ label, error, hint, children, required }: FieldProps) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-base-content/85">
        {label}
        {required && <span className="ml-0.5 text-primary">*</span>}
      </span>
      {children}
      {hint && !error && <span className="mt-1.5 block text-xs text-base-content/50">{hint}</span>}
      {error && (
        <span role="alert" className="mt-1.5 block text-xs font-medium text-error">
          {error}
        </span>
      )}
    </label>
  );
}
