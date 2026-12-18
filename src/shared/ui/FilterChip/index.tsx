import type { ReactNode } from 'react';

import { Button } from '../Button';
import styles from './FilterChip.module.css';

type FilterChipProps = {
  children: ReactNode;
  removeLabel: string;
  onRemove: () => void;
  className?: string;
};

export function FilterChip({ children, removeLabel, onRemove, className }: FilterChipProps) {
  return (
    <Button
      variant="unstyled"
      type="button"
      className={className ? `${styles.chip} ${className}` : styles.chip}
      aria-label={removeLabel}
      onClick={onRemove}
    >
      {children} <span aria-hidden="true">×</span>
    </Button>
  );
}
