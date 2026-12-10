import type { ReactNode } from 'react';

import styles from './StatusChip.module.css';

export type StatusTone = 'neutral' | 'pending' | 'info' | 'caution' | 'success' | 'danger';

type StatusChipProps = {
  tone: StatusTone;
  children: ReactNode;
};

export function StatusChip({ tone, children }: StatusChipProps) {
  return (
    <span className={styles.chip} data-tone={tone}>
      {children}
    </span>
  );
}
