export type AuthView = 'login' | 'signup' | 'forgot';

export interface LoginFormValues {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface SignupFormValues {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface ForgotPasswordValues {
  email: string;
}

export interface RegisterRequest {
  full_name: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface User {
  id: string;
  full_name: string;
  email: string;
  role: 'admin' | 'user';
  status: 'pending' | 'approved' | 'rejected';
}

export type LoginFormErrors = Partial<Record<keyof LoginFormValues, string>>;
export type SignupFormErrors = Partial<Record<keyof SignupFormValues, string>>;
export type ForgotPasswordErrors = Partial<Record<keyof ForgotPasswordValues, string>>;

export interface FormSubmissionState {
  status: 'idle' | 'submitting' | 'success' | 'error';
  message: string;
}
