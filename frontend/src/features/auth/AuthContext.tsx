import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { apiRequest, setCsrfToken } from '../../lib/apiClient';
import { queryClient } from '../../lib/queryClient';
import type { User } from '../../lib/types';
import { AuthContext } from './useAuth';

interface AuthPayload {
  user: User;
  csrfToken: string;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await apiRequest<{ user: User }>('/auth/me');
      setUser(res.data.user);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (input: { email: string; password: string }) => {
    const res = await apiRequest<AuthPayload>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    setCsrfToken(res.data.csrfToken);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const register = useCallback(async (input: { name: string; email: string; password: string }) => {
    const res = await apiRequest<AuthPayload>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    setCsrfToken(res.data.csrfToken);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const logout = useCallback(async () => {
    await apiRequest<{ loggedOut: boolean }>('/auth/logout', { method: 'POST' });
    setCsrfToken(null);
    setUser(null);
    queryClient.clear();
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}
