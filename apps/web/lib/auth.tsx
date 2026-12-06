'use client';

import { createContext, useCallback, useContext, type ReactNode } from 'react';
import { api } from './api';
import { useResource } from './hooks';
import { clearPrivateStorage } from './storage';
import type { User } from './types';

interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
  setUser: (user: User | null) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  user: null, loading: true, error: null, reload: () => {}, setUser: () => {}, logout: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const { data, setData, loading, error, reload } = useResource(api.me);
  const setUser = useCallback((user: User | null) => setData({ user }), [setData]);
  const logout = useCallback(async () => {
    await api.logout();
    clearPrivateStorage();
    setData({ user: null });
  }, [setData]);

  return (
    <AuthContext.Provider
      value={{ user: data?.user ?? null, loading: loading && !data, error: data ? null : error, reload, setUser, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

export function homeFor(user: User): string {
  return user.role === 'admin' ? '/admin' : user.role === 'partner' ? '/partner' : '/dashboard';
}

/** Only same-site relative paths are followed, and only for borrowers returning to what they were doing. */
export function afterSignIn(user: User, next: string | null): string {
  if (user.role === 'user' && next && /^\/(?![/\\])[^\\\s]*$/.test(next)) return next;
  return homeFor(user);
}
