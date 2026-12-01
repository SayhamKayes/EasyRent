import { createContext, useCallback, useMemo, useState, type ReactNode } from 'react';
import { api } from '../services/api';
import type { User, UserRole } from '../services/types';

export interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isOwner: boolean;
  isClient: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: {
    email: string;
    full_name: string;
    phone: string;
    role: UserRole;
    password: string;
  }) => Promise<User>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * AuthProvider stores the Bearer access token strictly in React memory
 * (never in localStorage or sessionStorage) for session security.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login({ email, password });
    setUser(res.user);
    setToken(res.access);
    return res.user;
  }, []);

  const register = useCallback(
    async (payload: {
      email: string;
      full_name: string;
      phone: string;
      role: UserRole;
      password: string;
    }) => {
      const res = await api.register(payload);
      setUser(res.user);
      setToken(res.access);
      return res.user;
    },
    []
  );

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      isOwner: user?.role === 'owner',
      isClient: user?.role === 'client',
      login,
      register,
      logout,
    }),
    [user, token, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
