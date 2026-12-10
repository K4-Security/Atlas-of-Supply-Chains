'use client';

import { useEffect, useRef, type InputHTMLAttributes, type ReactNode } from 'react';

import styles from './Checkbox.module.css';

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'className'> & {
  label: ReactNode;
  indeterminate?: boolean;
  strong?: boolean;
};

export function Checkbox({ label, indeterminate = false, strong = false, ...inputProps }: CheckboxProps) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);

  return (
    <label className={strong ? `${styles.label} ${styles.strong}` : styles.label}>
      <input ref={ref} type="checkbox" className={styles.input} {...inputProps} />
      <span>
        {label}
        {inputProps.required && (
          <span className="u-danger" aria-hidden="true">
            {' *'}
          </span>
        )}
      </span>
    </label>
  );
}
