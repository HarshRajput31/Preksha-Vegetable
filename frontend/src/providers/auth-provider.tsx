'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setAccessToken } from '@/lib/api';
import { disconnectSocket } from '@/lib/socket';
import type { User } from '@/lib/types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

interface RegisterInput {
  email: string;
  password: string;
  name: string;
  phone?: string;
  address?: string;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const applyToken = useCallback((t: string | null) => {
    setToken(t);
    setAccessToken(t);
  }, []);

  // On mount, try to silently restore the session via the refresh cookie.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await api.post<{ accessToken: string }>('/auth/refresh');
        if (cancelled) return;
        applyToken(data.accessToken);
        const me = await api.get<{ user: User }>('/auth/me');
        if (!cancelled) setUser(me.data.user);
      } catch {
        if (!cancelled) {
          applyToken(null);
          setUser(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [applyToken]);

  const login = useCallback(
    async (email: string, password: string) => {
      const { data } = await api.post<{ user: User; accessToken: string }>('/auth/login', {
        email,
        password,
      });
      applyToken(data.accessToken);
      setUser(data.user);
      return data.user;
    },
    [applyToken],
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      const { data } = await api.post<{ user: User; accessToken: string }>(
        '/auth/register',
        input,
      );
      applyToken(data.accessToken);
      setUser(data.user);
      return data.user;
    },
    [applyToken],
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      applyToken(null);
      setUser(null);
      disconnectSocket();
    }
  }, [applyToken]);

  const refreshUser = useCallback(async () => {
    const me = await api.get<{ user: User }>('/auth/me');
    setUser(me.data.user);
  }, []);

  const value = useMemo(
    () => ({ user, token, loading, login, register, logout, refreshUser }),
    [user, token, loading, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
