import type { ReactNode } from 'react';

import { Sidebar } from '../Sidebar';
import { TopNav } from '../TopNav';
import styles from './AppShell.module.css';

type AppShellProps = {
  children: ReactNode;
  account?: ReactNode;
  notifications?: ReactNode;
  banner?: ReactNode;
};

export function AppShell({ children, account, notifications, banner }: AppShellProps) {
  return (
    <div className={styles.shell}>
      <Sidebar />
      <div className={styles.column}>
        <TopNav withMenu account={account} notifications={notifications} />
        <main className={styles.main}>
          <div className={styles.content}>
            {banner}
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
