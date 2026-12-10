import type { ReactNode } from 'react';

import styles from './Page.module.css';

export type PageProps = {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
};

type PageViewProps = PageProps & {
  breadcrumb?: { label: string; trail: string[] };
};

export function PageView({ title, description, actions, children, breadcrumb }: PageViewProps) {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        {breadcrumb && breadcrumb.trail.length > 1 && (
          <nav aria-label={breadcrumb.label}>
            <ol className={styles.breadcrumb}>
              {breadcrumb.trail.map((item, i) => (
                <li key={item} aria-current={i === breadcrumb.trail.length - 1 ? 'page' : undefined}>
                  {item}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <div className={styles.titleRow}>
          <div className={styles.titleText}>
            <h1 className={styles.title}>{title}</h1>
            {description && <p className={styles.description}>{description}</p>}
          </div>
          {actions && <div className={styles.actions}>{actions}</div>}
        </div>
      </header>
      {children}
    </div>
  );
}
