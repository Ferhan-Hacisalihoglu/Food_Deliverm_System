import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  forgotPasswordRequest,
  getMeRequest,
  loginRequest,
  logoutRequest,
  registerRequest,
  resetPasswordRequest,
  type LoginInput,
  type RegisterInput,
} from '../api/auth';
import { refreshSession, setAccessToken } from '../api/client';
import { selectRoleRequest } from '../api/roles';
import type { AuthUser, ForgotPasswordResponse } from '../types/auth';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<ForgotPasswordResponse>;
  resetPassword: (token: string, password: string) => Promise<string>;
  refreshUser: () => Promise<void>;
  selectRole: (roleId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      const data = await refreshSession();

      if (!active) return;

      setUser(data?.user ?? null);
      setLoading(false);
    }

    restoreSession();

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (input: LoginInput) => {
    const data = await loginRequest(input);
    setUser(data.user);
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    await registerRequest(input);
    const data = await loginRequest({ email: input.email, password: input.password });
    setUser(data.user);
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } catch {
      // clear local session even if the request fails
    }

    setAccessToken(null);
    setUser(null);
  }, []);

  const forgotPassword = useCallback((email: string) => {
    return forgotPasswordRequest(email);
  }, []);

  const resetPassword = useCallback(async (token: string, password: string) => {
    const data = await resetPasswordRequest(token, password);
    return data.message;
  }, []);

  const refreshUser = useCallback(async () => {
    const data = await getMeRequest();
    setUser((current) => ({ ...current, ...data.user }));
  }, []);

  const selectRole = useCallback(async (roleId: string) => {
    await selectRoleRequest(roleId);

    const data = await refreshSession();

    if (!data) {
      throw new Error('Could not refresh session. Please sign in again.');
    }

    setUser(data.user);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      login,
      register,
      logout,
      forgotPassword,
      resetPassword,
      refreshUser,
      selectRole,
    }),
    [user, loading, login, register, logout, forgotPassword, resetPassword, refreshUser, selectRole],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return context;
}
