import type { ReactNode } from 'react';

import { TopNav } from '../TopNav';
import styles from './AuthLayout.module.css';

type AuthLayoutProps = {
  children: ReactNode;
  account?: ReactNode;
  footer?: ReactNode;
};

export function AuthLayout({ children, account, footer }: AuthLayoutProps) {
  return (
    <div className={footer ? `${styles.shell} ${styles.withFooter}` : styles.shell}>
      <TopNav account={account} />
      <main className={footer ? styles.full : styles.content}>{children}</main>
      {footer}
    </div>
  );
}
