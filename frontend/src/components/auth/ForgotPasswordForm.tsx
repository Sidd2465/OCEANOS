import { useState, type ChangeEvent, type FormEvent } from 'react';
import type {
  FormSubmissionState,
  ForgotPasswordErrors,
  ForgotPasswordValues,
} from '../../types/auth';
import { hasErrors, validateForgotPassword } from '../../utils/validation';
import Button from '../ui/Button';
import TextField from '../ui/TextField';
import styles from './AuthForms.module.css';

interface ForgotPasswordFormProps {
  onBackToSignIn: () => void;
}

const initialValues: ForgotPasswordValues = {
  email: '',
};

function ForgotPasswordForm({ onBackToSignIn }: ForgotPasswordFormProps) {
  const [values, setValues] = useState<ForgotPasswordValues>(initialValues);
  const [errors, setErrors] = useState<ForgotPasswordErrors>({});
  const [submission, setSubmission] = useState<FormSubmissionState>({
    status: 'idle',
    message: '',
  });

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setValues({ email: event.target.value });
    if (errors.email) {
      setErrors({});
    }
    if (submission.status !== 'idle') {
      setSubmission({ status: 'idle', message: '' });
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validateForgotPassword(values);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      setSubmission({ status: 'idle', message: '' });
      return;
    }

    setSubmission({
      status: 'success',
      message:
        'Demo mode: password reset is unavailable until the authentication backend is connected. No reset email was sent.',
    });
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <header className={styles.header}>
        <h1 className={styles.title}>Reset Password</h1>
        <p className={styles.subtitle}>
          Enter your account email and we’ll guide you through reset once the service is
          connected.
        </p>
      </header>

      <div className={styles.notice} role="note">
        <span className={styles.noticeTitle}>Forgot password interface</span>
        This is a frontend-only demo flow. Reset requests are not processed yet.
      </div>

      <TextField
        id="forgot-email"
        label="Email address"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="name@example.com"
        value={values.email}
        onChange={handleChange}
        error={errors.email}
        icon={
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <rect x="3" y="5" width="18" height="14" rx="2.5" />
            <path d="M4 7l8 6 8-6" />
          </svg>
        }
      />

      {submission.status === 'success' ? (
        <p className={styles.demoResult} role="status">
          {submission.message}
        </p>
      ) : null}

      <div className={styles.actionsStack}>
        <Button type="submit" variant="primary" fullWidth>
          Send reset instructions
        </Button>
        <Button type="button" variant="secondary" fullWidth onClick={onBackToSignIn}>
          Back to sign in
        </Button>
      </div>
    </form>
  );
}

export default ForgotPasswordForm;
