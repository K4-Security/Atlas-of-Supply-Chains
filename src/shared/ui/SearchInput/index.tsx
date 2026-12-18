import type { ComponentPropsWithRef } from 'react';

import fieldStyles from '../FormField/FormField.module.css';

type SearchInputProps = Omit<ComponentPropsWithRef<'input'>, 'type'>;

export function SearchInput({ className, ...props }: SearchInputProps) {
  return (
    <input
      {...props}
      type="search"
      className={className ? `${fieldStyles.control} ${className}` : fieldStyles.control}
    />
  );
}
