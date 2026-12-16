'use client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import { api, ApiError } from '@/lib/api';
import { authClient, betterAuthErrorMessage } from '@/lib/auth-client';
import type { User } from '@/lib/types';

export interface CustomerSignUpInput {
  name?: string;
  username: string;
  email: string;
  password: string;
  phone?: string;
  area?: string;
  address?: string;
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (identifier: string, password: string) => Promise<User>;
  signUpCustomer: (input: CustomerSignUpInput) => Promise<User>;
  loginWithGoogle: (nextPath?: string | null) => Promise<void>;
  logout: () => Promise<void>;
  logoutOtherDevices: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
  setUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
export const ME_KEY = ['me'] as const;

async function fetchCurrentUser(): Promise<User | null> {
  try {
    const response = await api.get<User>('/account/me');
    return response.data;
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      return null;
    }
    throw err;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<User | null>({
    queryKey: ME_KEY,
    queryFn: fetchCurrentUser,
    staleTime: 5 * 60_000,
    retry: false,
  });

  
  const clearOtherQueries = useCallback(() => {
    queryClient.removeQueries({
      predicate: (query) => query.queryKey[0] !== ME_KEY[0],
    });
  }, [queryClient]);

  const setUser = useCallback(
    (user: User | null) => queryClient.setQueryData(ME_KEY, user),
    [queryClient],
  );

  const refreshUser = useCallback(async () => {
    const user = await fetchCurrentUser();
    queryClient.setQueryData(ME_KEY, user);
    return user;
  }, [queryClient]);

  
  const login = useCallback(
    async (identifier: string, password: string) => {
      const normalized = identifier.trim().toLowerCase();
      const signInResult = normalized.includes('@')
        ? await authClient.signIn.email({ email: normalized, password })
        : await authClient.signIn.username({ username: normalized, password });

      if (signInResult.error) {
        throw new Error(
          betterAuthErrorMessage(signInResult.error, 'Incorrect username/email or password'),
        );
      }

      const user = await fetchCurrentUser();
      if (!user) {
        throw new Error('Signed in, but could not load your account profile');
      }

      clearOtherQueries();
      queryClient.setQueryData(ME_KEY, user);
      return user;
    },
    [clearOtherQueries, queryClient],
  );

  
  const signUpCustomer = useCallback(
    async (input: CustomerSignUpInput) => {
      const result = await authClient.signUp.email({
        name: input.name?.trim() || input.username,
        username: input.username,
        email: input.email,
        password: input.password,
        phone: input.phone || undefined,
        area: input.area || undefined,
        address: input.address || undefined,
      });

      if (result.error) {
        throw new Error(betterAuthErrorMessage(result.error, 'Could not create your account'));
      }

      const user = await fetchCurrentUser();
      if (!user) {
        throw new Error('Account created, but could not start your session');
      }

      clearOtherQueries();
      queryClient.setQueryData(ME_KEY, user);
      return user;
    },
    [clearOtherQueries, queryClient],
  );

  const loginWithGoogle = useCallback(async (nextPath?: string | null) => {
    const callbackPath = nextPath
      ? `/auth/callback?next=${encodeURIComponent(nextPath)}`
      : '/auth/callback';

    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const result = await authClient.signIn.social({
      provider: 'google',
      callbackURL: `${origin}${callbackPath}`,
      errorCallbackURL: `${origin}/login?error=google_auth_failed`,
    });

    if (result?.error) {
      throw new Error(betterAuthErrorMessage(result.error, 'Could not start Google sign-in'));
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await authClient.signOut();
    } finally {
      clearOtherQueries();
      queryClient.setQueryData(ME_KEY, null);
    }
  }, [clearOtherQueries, queryClient]);

  const logoutOtherDevices = useCallback(async () => {
    const result = await authClient.revokeOtherSessions();
    if (result.error) {
      throw new Error(betterAuthErrorMessage(result.error, 'Could not sign out other devices'));
    }
  }, []);

  const value = useMemo(
    () => ({
      user: data ?? null,
      isLoading,
      login,
      signUpCustomer,
      loginWithGoogle,
      logout,
      logoutOtherDevices,
      refreshUser,
      setUser,
    }),
    [data, isLoading, login, signUpCustomer, loginWithGoogle, logout, logoutOtherDevices, refreshUser, setUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
