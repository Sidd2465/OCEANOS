import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useAuth } from '../../contexts/useAuth';
import { ApiError } from '../../services/api';
import type { FormSubmissionState, LoginFormErrors, LoginFormValues } from '../../types/auth';
import { hasErrors, validateLogin } from '../../utils/validation';
import Button from '../ui/Button';
import Checkbox from '../ui/Checkbox';
import PasswordField from '../ui/PasswordField';
import TextField from '../ui/TextField';
import styles from './AuthForms.module.css';

interface LoginFormProps {
  onCreateAccount: () => void;
  onForgotPassword: () => void;
  onSuccess: () => void;
}

const initialValues: LoginFormValues = {
  email: '',
  password: '',
  rememberMe: false,
};

function LoginForm({ onCreateAccount, onForgotPassword, onSuccess }: LoginFormProps) {
  const { signIn } = useAuth();
  const [values, setValues] = useState<LoginFormValues>(initialValues);
  const [errors, setErrors] = useState<LoginFormErrors>({});
  const [submission, setSubmission] = useState<FormSubmissionState>({
    status: 'idle',
    message: '',
  });

  const handleChange =
    (field: keyof LoginFormValues) =>
    (event: ChangeEvent<HTMLInputElement>) => {
      const nextValue = field === 'rememberMe' ? event.target.checked : event.target.value;
      setValues((current) => ({ ...current, [field]: nextValue }));
      if (errors[field]) {
        setErrors((current) => ({ ...current, [field]: undefined }));
      }
      if (submission.status !== 'idle') {
        setSubmission({ status: 'idle', message: '' });
      }
    };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validateLogin(values);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      setSubmission({ status: 'idle', message: '' });
      return;
    }

    setSubmission({ status: 'submitting', message: '' });
    try {
      await signIn({
        email: values.email.trim(),
        password: values.password,
        rememberMe: values.rememberMe,
      });
      onSuccess();
    } catch (error) {
      setSubmission({
        status: 'error',
        message: error instanceof ApiError ? error.message : 'Sign-in failed. Please try again.',
      });
    }
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <header className={styles.header}>
        <h1 className={styles.title}>Welcome Back</h1>
        <p className={styles.subtitle}>Sign in to access your monitoring platform.</p>
      </header>

      <TextField
        id="login-email"
        label="Email address"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="name@example.com"
        value={values.email}
        onChange={handleChange('email')}
        error={errors.email}
        icon={
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <rect x="3" y="5" width="18" height="14" rx="2.5" />
            <path d="M4 7l8 6 8-6" />
          </svg>
        }
      />

      <PasswordField
        id="login-password"
        label="Password"
        name="password"
        autoComplete="current-password"
        placeholder="Enter your password"
        value={values.password}
        onChange={handleChange('password')}
        error={errors.password}
      />

      <div className={styles.row}>
        <Checkbox
          id="remember-me"
          label="Remember me"
          name="rememberMe"
          checked={values.rememberMe}
          onChange={handleChange('rememberMe')}
        />
        <button type="button" className={styles.inlineLink} onClick={onForgotPassword}>
          Forgot password?
        </button>
      </div>

      {submission.status === 'error' ? (
        <p className={styles.noticeStrong} role="alert">
          {submission.message}
        </p>
      ) : null}

      <Button
        type="submit"
        variant="primary"
        fullWidth
        disabled={submission.status === 'submitting'}
        aria-busy={submission.status === 'submitting'}
      >
        {submission.status === 'submitting' ? 'Signing in…' : <>Sign in <span aria-hidden="true">→</span></>}
      </Button>

      <div className={styles.separator}>or</div>

      <Button type="button" variant="secondary" fullWidth onClick={onCreateAccount}>
        <span aria-hidden="true">＋</span> Create an Account
      </Button>

      <p className={styles.footerText}>
        New to OCEANOS?{' '}
        <button type="button" className={styles.inlineLink} onClick={onCreateAccount}>
          Sign up
        </button>
      </p>
    </form>
  );
}

export default LoginForm;
