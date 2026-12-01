import type { InputHTMLAttributes } from 'react';
import styles from './Checkbox.module.css';

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'className'> {
  id: string;
  label: string;
}

function Checkbox({ id, label, ...inputProps }: CheckboxProps) {
  return (
    <label className={styles.wrapper} htmlFor={id}>
      <input id={id} type="checkbox" className={styles.input} {...inputProps} />
      <span className={styles.box} aria-hidden="true">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M3.5 8.5l2.8 2.8 6.2-6.8" />
        </svg>
      </span>
      <span className={styles.label}>{label}</span>
    </label>
  );
}

export default Checkbox;
