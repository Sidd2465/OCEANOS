import { useState, type InputHTMLAttributes } from 'react';
import styles from './TextField.module.css';
import passwordStyles from './PasswordField.module.css';

interface PasswordFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'className' | 'type'> {
  id: string;
  label: string;
  error?: string;
  hint?: string;
}

function PasswordField({ id, label, error, hint, ...inputProps }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error ? errorId : null, hint ? hintId : null]
    .filter(Boolean)
    .join(' ') || undefined;

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <div className={styles.inputWrap}>
        <span className={styles.icon} aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <rect x="4" y="10" width="16" height="10" rx="2.5" />
            <path d="M8 10V7.5a4 4 0 1 1 8 0V10" />
          </svg>
        </span>
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          className={[
            styles.input,
            styles.withIcon,
            passwordStyles.inputWithToggle,
            error ? styles.inputError : '',
          ]
            .filter(Boolean)
            .join(' ')}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={describedBy}
          {...inputProps}
        />
        <button
          type="button"
          className={passwordStyles.toggle}
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
        >
          {visible ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M3 3l18 18" />
              <path d="M10.6 10.6a3 3 0 004.24 4.24" />
              <path d="M9.88 5.09A10.94 10.94 0 0112 4.8c5 0 9.27 3.11 11 7.2a11.8 11.8 0 01-4.06 5.14" />
              <path d="M6.61 6.61A11.82 11.82 0 001 12c1.73 4.09 6 7.2 11 7.2 1.48 0 2.9-.27 4.21-.77" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M1 12s4-7.2 11-7.2S23 12 23 12s-4 7.2-11 7.2S1 12 1 12z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
        </button>
      </div>
      {hint && !error ? (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export default PasswordField;
