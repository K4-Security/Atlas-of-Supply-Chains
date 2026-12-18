import type { InputHTMLAttributes } from 'react';

import { FormField } from '../FormField';
import fieldStyles from '../FormField/FormField.module.css';

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'className'> & {
  label: string;
  hint?: string;
  error?: string;
  requiredLabel?: string;
  hideLabel?: boolean;
};

export function TextField({ label, hint, error, required, requiredLabel, hideLabel, ...inputProps }: TextFieldProps) {
  return (
    <FormField
      label={label}
      hint={hint}
      error={error}
      required={required}
      requiredLabel={requiredLabel}
      hideLabel={hideLabel}
    >
      {(control) => <input className={fieldStyles.control} {...inputProps} {...control} />}
    </FormField>
  );
}
