import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, onAuthEvent } from '@/api/client';
import { authApi } from '@/api/endpoints';
import { qk } from '@/api/query-keys';
import type { User } from '@/api/types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  setUser: (u: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  const { data: user = null, isPending } = useQuery({
    queryKey: qk.me,
    queryFn: async () => {
      try {
        return (await authApi.me()).user;
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) return null;
        throw err;
      }
    },
    staleTime: 5 * 60_000,
    retry: false,
  });

  const setUser = useCallback((u: User | null) => queryClient.setQueryData(qk.me, u), [queryClient]);

  useEffect(
    () =>
      onAuthEvent((event) => {
        if (event === 'unauthorized') {
          queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== qk.me[0] });
          setUser(null);
        }
        if (event === 'must-change-password') queryClient.invalidateQueries({ queryKey: qk.me });
      }),
    [queryClient, setUser],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading: isPending,
      login: async (email, password) => {
        const { user: u } = await authApi.login(email, password);
        setUser(u);
        return u;
      },
      logout: async () => {
        await authApi.logout().catch(() => undefined);
        queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== qk.me[0] });
        setUser(null);
      },
      setUser,
    }),
    [user, isPending, setUser, queryClient],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth precisa estar dentro de AuthProvider');
  return ctx;
}
