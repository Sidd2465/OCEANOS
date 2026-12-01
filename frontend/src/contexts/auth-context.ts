import { createContext } from 'react';
import type { User } from '../types/auth';

export type AuthApiStatus = 'checking' | 'connected' | 'unavailable';

export interface AuthContextValue {
  user: User | null;
  apiStatus: AuthApiStatus;
  signIn: (payload: { email: string; password: string; rememberMe: boolean }) => Promise<User>;
  register: (payload: { full_name: string; email: string; password: string }) => Promise<User>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
