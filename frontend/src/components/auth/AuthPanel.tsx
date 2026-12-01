import { useState } from 'react';
import { useAuth } from '../../contexts/useAuth';
import { ApiError } from '../../services/api';
import type { AuthView } from '../../types/auth';
import Button from '../ui/Button';
import formStyles from './AuthForms.module.css';
import ForgotPasswordForm from './ForgotPasswordForm';
import LoginForm from './LoginForm';
import SignupForm from './SignupForm';
import styles from './AuthPanel.module.css';

function AuthPanel({ initialView = 'login', navigate, onLoginSuccess }: {
  initialView?: AuthView;
  navigate: (nextPath: string, replace?: boolean) => void;
  onLoginSuccess: () => void;
}) {
  const { user, apiStatus, signOut } = useAuth();
  const [logoutError, setLogoutError] = useState('');
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    setLogoutError('');
    try {
      await signOut();
    } catch (error) {
      setLogoutError(error instanceof ApiError ? error.message : 'Sign-out failed. Please try again.');
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <div className={styles.panel}>
      <div className={styles.brandBlock}>
        <div className={styles.logo} aria-hidden="true">
          <svg viewBox="0 0 32 32" fill="none">
            <path
              d="M4 20.5C8.5 17 12.5 17 16 20.5C19.5 24 23.5 24 28 20.5"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <path
              d="M4 13.5C8.5 10 12.5 10 16 13.5C19.5 17 23.5 17 28 13.5"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              opacity="0.75"
            />
          </svg>
        </div>
        <p className={styles.brandName}>OCEANOS</p>
        <p className={styles.demoBadge}>
          {apiStatus === 'checking'
            ? 'Connecting to authentication service'
            : apiStatus === 'connected'
              ? 'Authentication service connected'
              : 'Authentication service unavailable'}
        </p>
      </div>

      {user?.status === 'approved' ? (
        <section>
          <header className={formStyles.header}>
            <h1 className={formStyles.title}>Welcome, {user.full_name}</h1>
            <p className={formStyles.subtitle}>You are signed in to OCEANOS.</p>
          </header>
          <div className={formStyles.notice}>
            <span className={formStyles.noticeTitle}>Account</span>
            {user.email} · {user.role}
          </div>
          {logoutError ? (
            <p className={formStyles.noticeStrong} role="alert">
              {logoutError}
            </p>
          ) : null}
          <Button
            type="button"
            variant="primary"
            fullWidth
            disabled={isSigningOut}
            aria-busy={isSigningOut}
            onClick={handleSignOut}
          >
            {isSigningOut ? 'Signing out…' : 'Sign out'}
          </Button>
        </section>
      ) : initialView === 'login' ? (
        <LoginForm
          onCreateAccount={() => navigate('/signup')}
          onForgotPassword={() => navigate('/forgot-password')}
          onSuccess={onLoginSuccess}
        />
      ) : null}
      {initialView === 'signup' ? <SignupForm onSignIn={() => navigate('/login')} /> : null}
      {initialView === 'forgot' ? (
        <ForgotPasswordForm onBackToSignIn={() => navigate('/login')} />
      ) : null}
    </div>
  );
}

export default AuthPanel;
