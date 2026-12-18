'use client';

import type { InputHTMLAttributes, MouseEvent } from 'react';
import { useLocale, useTranslations } from 'next-intl';

import fieldStyles from '../FormField/FormField.module.css';
import { FormField } from '../FormField';
import { Icon } from '../Icon';
import styles from './DateInput.module.css';

type DateInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'className'> & {
  value?: string;
  className?: string;
};

/** Formats a calendar date in UTC so the displayed day is stable across time zones. */
export const formatDateValue = (value: string, locale: string) => {
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
};

export function DateInput({ value = '', className, disabled, onClick, ...inputProps }: DateInputProps) {
  const t = useTranslations('common');
  const locale = useLocale();
  const openPicker = (e: MouseEvent<HTMLInputElement>) => {
    onClick?.(e);
    try {
      e.currentTarget.showPicker?.();
    } catch {
      // Unsupported or already open: the browser default applies
    }
  };

  return (
    <span
      className={`${fieldStyles.control} ${styles.box} ${className ?? ''}`}
      data-invalid={inputProps['aria-invalid'] ? 'true' : undefined}
      data-disabled={disabled || undefined}
    >
      <span className={value ? styles.value : styles.placeholder} aria-hidden="true">
        {value ? formatDateValue(value, locale) : t('date.placeholder')}
      </span>
      <Icon name="calendar" size="sm" className={styles.icon} />
      <input
        type="date"
        className={styles.native}
        value={value}
        disabled={disabled}
        lang={locale}
        onClick={openPicker}
        {...inputProps}
      />
    </span>
  );
}

type DateFieldProps = Omit<DateInputProps, 'id'> & {
  label: string;
  hint?: string;
  error?: string;
  requiredLabel?: string;
};

export function DateField({ label, hint, error, required, requiredLabel, ...inputProps }: DateFieldProps) {
  return (
    <FormField label={label} hint={hint} error={error} required={required} requiredLabel={requiredLabel}>
      {(control) => <DateInput {...inputProps} {...control} />}
    </FormField>
  );
}
