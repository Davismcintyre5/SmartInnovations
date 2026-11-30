import { createContext, useContext, useEffect, useState, useCallback, useRef, ReactNode } from 'react';
import api, { setAccessToken, setAuthFailureHandler } from '@/api/axios';
import * as publicAuth from '@/api/public/auth';
import * as adminAuth from '@/api/admin/auth';
import type { AuthUser, LoginPayload, RegisterPayload, User, UserSettings } from '@/types';

type Status = 'loading' | 'authenticated' | 'unauthenticated' | 'pending';

function hasAdminAccess(authUser: AuthUser | null) {
  return authUser?.role === 'admin' || authUser?.roles?.includes('admin') === true;
}

interface AuthContextValue {
  user: AuthUser | null;
  fullUser: User | null;
  settings: UserSettings | null;
  status: Status;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isPending: boolean;
  login: (payload: LoginPayload) => Promise<AuthUser>;
  adminLogin: (payload: LoginPayload) => Promise<AuthUser>;
  register: (payload: RegisterPayload) => Promise<{ user: User }>;
  logout: () => Promise<void>;
  updateUser: (partial: Partial<AuthUser>) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [fullUser, setFullUser] = useState<User | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const initialised = useRef(false);

  const clear = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    setFullUser(null);
    setSettings(null);
    setStatus('unauthenticated');
  }, []);

  const hydrate = useCallback(async (authUser: AuthUser) => {
    setUser(authUser);
    setStatus(authUser.status === 'pending' ? 'pending' : 'authenticated');
    try {
      const endpoint = hasAdminAccess(authUser) ? '/admin/auth/me' : '/auth/me';
      const { data } = await api.get(endpoint);
      setFullUser(data.data.user);
      setSettings(data.data.settings);
    } catch {}
  }, []);

  useEffect(() => {
    setAuthFailureHandler(() => clear());
    return () => setAuthFailureHandler(null);
  }, [clear]);

  useEffect(() => {
    if (initialised.current) return;
    initialised.current = true;

    (async () => {
      try {
        const { accessToken } = await publicAuth.refresh();
        setAccessToken(accessToken);
        const res = await api.get('/auth/me');
        const u: User = res.data.data.user;
        await hydrate({
          id: u.id, fullName: u.fullName, email: u.email,
          role: u.role, roles: u.roles, status: u.status, avatarUrl: u.avatarUrl,
          emailVerified: u.emailVerified,
        });
      } catch {
        clear();
      }
    })();
  }, [clear, hydrate]);

  const login = useCallback(async (payload: LoginPayload) => {
    const res = await publicAuth.login(payload);
    setAccessToken(res.accessToken);
    await hydrate(res.user);
    return res.user;
  }, [hydrate]);

  const adminLogin = useCallback(async (payload: LoginPayload) => {
    const res = await adminAuth.adminLogin(payload);
    setAccessToken(res.accessToken);
    await hydrate(res.user);
    return res.user;
  }, [hydrate]);

  const register = useCallback(async (payload: RegisterPayload) => {
    const res = await publicAuth.register(payload);
    return res;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (hasAdminAccess(user)) await adminAuth.adminLogout();
      else await publicAuth.logout();
    } catch {}
    clear();
  }, [clear, user]);

  const updateUser = useCallback((partial: Partial<AuthUser>) => {
    setUser((prev) => (prev ? { ...prev, ...partial } : prev));
    setFullUser((prev) => (prev ? { ...prev, ...partial } as User : prev));
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.get(hasAdminAccess(user) ? '/admin/auth/me' : '/auth/me');
      setFullUser(res.data.data.user);
      setSettings(res.data.data.settings);
    } catch {}
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        user, fullUser, settings, status,
        isAuthenticated: status === 'authenticated',
        isAdmin: hasAdminAccess(user),
        isPending: status === 'pending',
        login, adminLogin, register, logout, updateUser, refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}