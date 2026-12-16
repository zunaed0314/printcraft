import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiError, fieldIssues } from './api';

/**
 * Pushes server-side validation / conflict errors onto the matching form fields.
 * Returns true if at least one field was set (so the caller can skip the generic toast).
 */
export function applyServerErrors<T extends FieldValues>(err: unknown, setError: UseFormSetError<T>): boolean {
  if (!(err instanceof ApiError)) return false;
  let applied = false;

  fieldIssues(err).forEach((issue) => {
    setError(issue.field as Path<T>, { message: issue.message });
    applied = true;
  });

  if (err.code === 'DUPLICATE_KEY') {
    const field = (err.details as { field?: unknown } | undefined)?.field;
    if (typeof field === 'string') {
      setError(field as Path<T>, { message: err.message });
      applied = true;
    }
  }
  return applied;
}
