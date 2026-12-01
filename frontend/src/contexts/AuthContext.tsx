import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { ApiError, authApi } from '../services/api';
import type { LoginRequest, RegisterRequest, User } from '../types/auth';
import { AuthContext, type AuthApiStatus } from './auth-context';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [apiStatus, setApiStatus] = useState<AuthApiStatus>('checking');

  useEffect(() => {
    let active = true;
    authApi.currentUser()
      .then((currentUser) => {
        if (!active) return;
        setUser(currentUser.status === 'approved' ? currentUser : null);
        setApiStatus('connected');
      })
      .catch((error: unknown) => {
        if (!active) return;
        setUser(null);
        setApiStatus(error instanceof ApiError && error.status > 0 ? 'connected' : 'unavailable');
      });

    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (payload: LoginRequest) => {
    try {
      const signedInUser = await authApi.login(payload);
      if (signedInUser.status !== 'approved') {
        setUser(null);
        const pending = signedInUser.status === 'pending';
        throw new ApiError(
          pending
            ? 'Your account is awaiting administrator approval.'
            : 'This account has not been approved for dashboard access.',
          403,
          pending ? 'account_pending' : 'account_not_approved',
        );
      }
      setUser(signedInUser);
      setApiStatus('connected');
      return signedInUser;
    } catch (error) {
      if (error instanceof ApiError && error.status > 0) setApiStatus('connected');
      throw error;
    }
  }, []);

  const register = useCallback(async (payload: RegisterRequest) => {
    try {
      const registeredUser = await authApi.register(payload);
      setApiStatus('connected');
      return registeredUser;
    } catch (error) {
      if (error instanceof ApiError && error.status > 0) setApiStatus('connected');
      throw error;
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({ user, apiStatus, signIn, register, signOut }),
    [user, apiStatus, signIn, register, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
