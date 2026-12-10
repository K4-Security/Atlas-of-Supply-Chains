import type { TextareaHTMLAttributes } from 'react';

import { FormField } from '../FormField';
import fieldStyles from '../FormField/FormField.module.css';
import styles from './Textarea.module.css';

type TextareaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id' | 'className'> & {
  label: string;
  hint?: string;
  error?: string;
  requiredLabel?: string;
};

export function Textarea({ label, hint, error, required, requiredLabel, rows = 4, ...props }: TextareaProps) {
  return (
    <FormField label={label} hint={hint} error={error} required={required} requiredLabel={requiredLabel}>
      {(control) => (
        <textarea className={`${fieldStyles.control} ${styles.textarea}`} rows={rows} {...props} {...control} />
      )}
    </FormField>
  );
}
