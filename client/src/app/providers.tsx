'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '@/hooks/useAuth';
import { ApiError } from '@/lib/api';

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
            // Never retry client errors (4xx) - they will not fix themselves.
            retry: (count, err) =>
              !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 2,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={client}>
      <AuthProvider>
        {children}
        <Toaster
          position="top-center"
          toastOptions={{
            duration: 3500,
            style: {
              fontSize: '0.875rem',
              fontWeight: 500,
              background: '#181715',
              color: '#F6F4EF',
              borderRadius: '0.5rem',
              padding: '0.625rem 0.9rem',
              boxShadow: '0 10px 25px -8px rgba(24, 23, 21, 0.3)',
            },
            success: {
              iconTheme: { primary: '#4ADE80', secondary: '#181715' },
            },
            error: {
              iconTheme: { primary: '#F87171', secondary: '#181715' },
            },
          }}
        />
      </AuthProvider>
    </QueryClientProvider>
  );
}
