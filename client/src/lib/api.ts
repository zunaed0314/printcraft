import type { PageMeta } from './types';

export interface FieldIssue {
  field: string;
  message: string;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
    public readonly requestId?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Extracts per-field validation messages when the server returns a 422 `VALIDATION_ERROR`. */
export function fieldIssues(err: unknown): FieldIssue[] {
  if (!(err instanceof ApiError) || !Array.isArray(err.details)) return [];
  return err.details.filter(
    (item): item is FieldIssue =>
      Boolean(item) && typeof item.field === 'string' && typeof item.message === 'string',
  );
}

export interface ApiResult<T> {
  data: T;
  meta?: PageMeta;
}

type QueryValue = string | number | boolean | undefined | null;
type Query = Record<string, QueryValue>;

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  query?: Query;
  body?: unknown;
  signal?: AbortSignal;
}

const API_BASE = '/api';

function buildUrl(path: string, query?: Query): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value));
    }
  }
  const queryString = params.toString();
  return `${API_BASE}${path}${queryString ? `?${queryString}` : ''}`;
}

/**
 * Lightweight fetch wrapper for PrintCraft's Express REST endpoints.
 * Better Auth cookies are sent automatically via `credentials: 'include'`.
 */
async function send<T>(path: string, options: RequestOptions): Promise<ApiResult<T>> {
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers: Record<string, string> = {
    // Required by Express `csrfGuard` on state-changing requests.
    'X-Requested-With': 'XMLHttpRequest',
  };

  if (options.body !== undefined && !isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, options.query), {
      method: options.method ?? 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers,
      body:
        options.body === undefined
          ? undefined
          : isFormData
            ? (options.body as FormData)
            : JSON.stringify(options.body),
      signal: options.signal,
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Cannot reach the server. Check your connection and try again.',
    );
  }

  if (response.status === 204) {
    return { data: undefined as T };
  }

  let json: {
    success?: boolean;
    data?: T;
    meta?: PageMeta;
    error?: { code: string; message: string; details?: unknown; requestId?: string };
  } | null = null;

  try {
    json = await response.json();
  } catch {
    // Non-JSON error response
  }

  if (!response.ok || !json?.success) {
    const serverError = json?.error;
    throw new ApiError(
      response.status,
      serverError?.code ?? 'UNKNOWN_ERROR',
      serverError?.message ?? `Request failed (${response.status})`,
      serverError?.details,
      serverError?.requestId,
    );
  }

  return { data: json.data as T, meta: json.meta };
}

export const api = {
  request: <T>(path: string, opts: RequestOptions = {}) => send<T>(path, opts),
  get: <T>(path: string, query?: Query, signal?: AbortSignal) => send<T>(path, { query, signal }),
  post: <T>(path: string, body?: unknown) => send<T>(path, { method: 'POST', body: body ?? {} }),
  put: <T>(path: string, body?: unknown) => send<T>(path, { method: 'PUT', body: body ?? {} }),
  patch: <T>(path: string, body?: unknown) => send<T>(path, { method: 'PATCH', body: body ?? {} }),
  delete: <T>(path: string) => send<T>(path, { method: 'DELETE' }),
  upload: <T>(path: string, form: FormData, method: 'POST' | 'PATCH' = 'POST') =>
    send<T>(path, { method, body: form }),
};

export function errorMessage(err: unknown, fallback = 'Something went wrong'): string {
  if (err instanceof ApiError) {
    const first = fieldIssues(err)[0];
    return first && err.code === 'VALIDATION_ERROR' ? `${first.field}: ${first.message}` : err.message;
  }
  return err instanceof Error ? err.message : fallback;
}
