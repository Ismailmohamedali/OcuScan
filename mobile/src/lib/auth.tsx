import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { api, loadSaved, setOnUnauthorized, setToken } from './api';
import type { User } from './types';

type AuthState = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (body: Parameters<typeof api.register>[0]) => Promise<User>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  setUser: (u: User) => void;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(async () => {
    await setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setOnUnauthorized(() => void logout());
    (async () => {
      const { token } = await loadSaved();
      if (token) {
        try {
          setUser(await api.me());
        } catch {
          await setToken(null);
        }
      }
      setLoading(false);
    })();
  }, [logout]);

  const value = useMemo<AuthState>(() => ({
    user,
    loading,
    setUser,
    logout,
    login: async (email, password) => {
      const res = await api.login(email.trim(), password);
      await setToken(res.access_token);
      setUser(res.user);
      return res.user;
    },
    register: async (body) => {
      const res = await api.register(body);
      await setToken(res.access_token);
      setUser(res.user);
      return res.user;
    },
    refresh: async () => setUser(await api.me()),
  }), [user, loading, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

/** Each role has its own home screen. */
export const homeFor = (role: User['role']) =>
  role === 'doctor' ? '/doctor' : role === 'admin' ? '/admin' : '/patient';
