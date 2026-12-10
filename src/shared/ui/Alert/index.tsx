import type { ReactNode } from 'react';

import styles from './Alert.module.css';

type AlertProps = {
  tone?: 'danger' | 'info' | 'warning' | 'success';
  children: ReactNode;
};

export function Alert({ tone = 'info', children }: AlertProps) {
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={`${styles.alert} ${styles[tone]}`}>
      {children}
    </div>
  );
}
