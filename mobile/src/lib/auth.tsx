import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { api, loadSaved, setOnUnauthorized, setToken } from './api';
import { getItem, setItem } from './storage';
import type { Role, User } from './types';

const ACCOUNTS_KEY = 'ocuscan.accounts';

export type SavedAccount = {
  id: number;
  name: string;
  email: string;
  role: Role;
  token: string | null;
};

type AuthState = {
  user: User | null;
  loading: boolean;
  accounts: SavedAccount[];
  login: (email: string, password: string) => Promise<User>;
  register: (body: Parameters<typeof api.register>[0]) => Promise<User>;
  continueAs: (account: SavedAccount) => Promise<User | null>;
  switchAccount: () => Promise<void>;
  forgetAccount: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  setUser: (u: User) => void;
};

const AuthContext = createContext<AuthState | null>(null);

async function readAccounts(): Promise<SavedAccount[]> {
  try {
    const raw = await getItem(ACCOUNTS_KEY);
    return raw ? (JSON.parse(raw) as SavedAccount[]) : [];
  } catch {
    return [];
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState<SavedAccount[]>([]);

  const saveAccounts = useCallback(async (next: SavedAccount[]) => {
    setAccounts(next);
    await setItem(ACCOUNTS_KEY, JSON.stringify(next));
  }, []);

  const remember = useCallback(async (u: User, token: string | null) => {
    const current = await readAccounts();
    const entry: SavedAccount = { id: u.id, name: u.name, email: u.email, role: u.role, token };
    await saveAccounts([entry, ...current.filter((a) => a.email !== u.email)]);
  }, [saveAccounts]);

  const dropToken = useCallback(async (email: string) => {
    const current = await readAccounts();
    await saveAccounts(current.map((a) => (a.email === email ? { ...a, token: null } : a)));
  }, [saveAccounts]);

  const signOutLocally = useCallback(async () => {
    await setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setOnUnauthorized(() => void signOutLocally());
    (async () => {
      setAccounts(await readAccounts());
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
  }, [signOutLocally]);

  const startSession = useCallback(async (token: string, u: User) => {
    await setToken(token);
    setUser(u);
    await remember(u, token);
    return u;
  }, [remember]);

  const value = useMemo<AuthState>(() => ({
    user,
    loading,
    accounts,
    setUser,
    login: async (email, password) => {
      const res = await api.login(email.trim(), password);
      return startSession(res.access_token, res.user);
    },
    register: async (body) => {
      const res = await api.register(body);
      return startSession(res.access_token, res.user);
    },
    continueAs: async (account) => {
      if (!account.token) return null;
      await setToken(account.token);
      try {
        const u = await api.me();
        setUser(u);
        await remember(u, account.token);
        return u;
      } catch {
        await setToken(null);
        await dropToken(account.email);
        return null;
      }
    },
    switchAccount: signOutLocally,
    forgetAccount: async (email) => {
      const current = await readAccounts();
      await saveAccounts(current.filter((a) => a.email !== email));
    },
    logout: async () => {
      if (user) await dropToken(user.email);
      await signOutLocally();
    },
    refresh: async () => setUser(await api.me()),
  }), [user, loading, accounts, startSession, remember, dropToken, signOutLocally, saveAccounts]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

export const homeFor = (role: User['role']) =>
  role === 'doctor' ? '/doctor' : role === 'admin' ? '/admin' : '/patient';
