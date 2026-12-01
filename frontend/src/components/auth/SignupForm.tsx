import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useAuth } from '../../contexts/useAuth';
import { ApiError } from '../../services/api';
import type { FormSubmissionState, SignupFormErrors, SignupFormValues } from '../../types/auth';
import { hasErrors, validateSignup } from '../../utils/validation';
import Button from '../ui/Button';
import PasswordField from '../ui/PasswordField';
import TextField from '../ui/TextField';
import styles from './AuthForms.module.css';

interface SignupFormProps {
  onSignIn: () => void;
}

const initialValues: SignupFormValues = {
  fullName: '',
  email: '',
  password: '',
  confirmPassword: '',
};

function SignupForm({ onSignIn }: SignupFormProps) {
  const { register } = useAuth();
  const [values, setValues] = useState<SignupFormValues>(initialValues);
  const [errors, setErrors] = useState<SignupFormErrors>({});
  const [submission, setSubmission] = useState<FormSubmissionState>({
    status: 'idle',
    message: '',
  });

  const handleChange =
    (field: keyof SignupFormValues) => (event: ChangeEvent<HTMLInputElement>) => {
      setValues((current) => ({ ...current, [field]: event.target.value }));
      if (errors[field]) {
        setErrors((current) => ({ ...current, [field]: undefined }));
      }
      if (submission.status !== 'idle') {
        setSubmission({ status: 'idle', message: '' });
      }
    };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validateSignup(values);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      setSubmission({ status: 'idle', message: '' });
      return;
    }

    setSubmission({ status: 'submitting', message: '' });
    try {
      await register({
        full_name: values.fullName.trim(),
        email: values.email.trim(),
        password: values.password,
      });
      setValues(initialValues);
      setSubmission({
        status: 'success',
        message: 'Your account request was submitted. An administrator must approve your account before you can sign in.',
      });
    } catch (error) {
      setSubmission({
        status: 'error',
        message: error instanceof ApiError ? error.message : 'Account request failed. Please try again.',
      });
    }
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <header className={styles.header}>
        <h1 className={styles.title}>Create Account</h1>
        <p className={styles.subtitle}>Request access to the OCEANOS monitoring platform.</p>
      </header>

      <div className={`${styles.notice} ${styles.noticeStrong}`} role="note">
        <span className={styles.noticeTitle}>Administrator approval required</span>
        New accounts must be reviewed and approved by an administrator before sign-in access is
        enabled.
      </div>

      <TextField
        id="signup-name"
        label="Full name"
        name="fullName"
        type="text"
        autoComplete="name"
        placeholder="Enter your full name"
        value={values.fullName}
        onChange={handleChange('fullName')}
        error={errors.fullName}
        icon={
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 20a8 8 0 0116 0" />
          </svg>
        }
      />

      <TextField
        id="signup-email"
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
        id="signup-password"
        label="Password"
        name="password"
        autoComplete="new-password"
        placeholder="Create a password"
        value={values.password}
        onChange={handleChange('password')}
        error={errors.password}
        hint="Use at least 8 characters."
      />

      <PasswordField
        id="signup-confirm-password"
        label="Confirm password"
        name="confirmPassword"
        autoComplete="new-password"
        placeholder="Re-enter your password"
        value={values.confirmPassword}
        onChange={handleChange('confirmPassword')}
        error={errors.confirmPassword}
      />

      {submission.status === 'success' ? (
        <p className={styles.demoResult} role="status">
          {submission.message}
        </p>
      ) : null}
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
        {submission.status === 'submitting' ? 'Submitting request…' : 'Request account'}
      </Button>

      <p className={styles.footerText}>
        Already have an account?{' '}
        <button type="button" className={styles.inlineLink} onClick={onSignIn}>
          Sign in
        </button>
      </p>
    </form>
  );
}

export default SignupForm;
