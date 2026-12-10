import { useId, type ReactNode } from 'react';

import styles from './FormField.module.css';

/** Accessibility attributes passed from the label and message wrapper to its form control. */
export type FieldControlProps = {
  id: string;
  required?: boolean;
  'aria-invalid'?: true;
  'aria-describedby'?: string;
};

type FormFieldProps = {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  requiredLabel?: string;
  hideLabel?: boolean;
  children: (control: FieldControlProps) => ReactNode;
};

export function FormField({ label, required, hint, error, requiredLabel, hideLabel, children }: FormFieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={hideLabel ? 'visually-hidden' : styles.label}>
        {label}
        {required && (
          <span className={styles.required}>
            <span aria-hidden="true"> *</span>
            {requiredLabel && <span className="visually-hidden"> ({requiredLabel})</span>}
          </span>
        )}
      </label>
      {children({
        id,
        required,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': describedBy,
      })}
      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
