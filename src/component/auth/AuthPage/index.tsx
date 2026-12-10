import type { ReactNode } from 'react';

import styles from './AuthPage.module.css';

export function AuthPage({ children }: { children: ReactNode }) {
  return <div className={styles.page}>{children}</div>;
}
