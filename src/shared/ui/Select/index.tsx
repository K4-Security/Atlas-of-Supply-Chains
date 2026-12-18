import type { SelectHTMLAttributes } from 'react';

import { FormField } from '../FormField';
import fieldStyles from '../FormField/FormField.module.css';

export type SelectOption = {
  value: string;
  label: string;
  description?: string;
  keywords?: string;
  flag?: string;
  disabled?: boolean;
};

type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id' | 'className' | 'children'> & {
  label: string;
  options: SelectOption[];
  placeholder?: string;
  hint?: string;
  error?: string;
  requiredLabel?: string;
  hideLabel?: boolean;
};

export function Select({
  label,
  options,
  placeholder,
  hint,
  error,
  required,
  requiredLabel,
  hideLabel,
  ...selectProps
}: SelectProps) {
  return (
    <FormField
      label={label}
      hint={hint}
      error={error}
      required={required}
      requiredLabel={requiredLabel}
      hideLabel={hideLabel}
    >
      {(control) => (
        <select className={fieldStyles.control} {...selectProps} {...control}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </FormField>
  );
}
