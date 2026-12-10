import type { ReactNode } from 'react';

import styles from './ResponsiveGrid.module.css';

type ResponsiveGridProps = {
  variant: 'kpi' | 'boxes';
  children: ReactNode;
};

export function ResponsiveGrid({ variant, children }: ResponsiveGridProps) {
  return <div className={`${styles.grid} ${styles[variant]}`}>{children}</div>;
}
