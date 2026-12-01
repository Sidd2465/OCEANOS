import type { InputHTMLAttributes, ReactNode } from 'react';
import styles from './TextField.module.css';

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'className'> {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  icon?: ReactNode;
}

function TextField({
  id,
  label,
  error,
  hint,
  icon,
  type = 'text',
  ...inputProps
}: TextFieldProps) {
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
        {icon ? <span className={styles.icon}>{icon}</span> : null}
        <input
          id={id}
          type={type}
          className={[
            styles.input,
            icon ? styles.withIcon : '',
            error ? styles.inputError : '',
          ]
            .filter(Boolean)
            .join(' ')}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={describedBy}
          {...inputProps}
        />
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

export default TextField;
