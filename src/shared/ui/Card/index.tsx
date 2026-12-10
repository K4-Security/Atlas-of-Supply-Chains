import type { ReactNode } from 'react';

import styles from './Card.module.css';

type CardProps = {
  title?: string;
  actions?: ReactNode;
  tone?: 'default' | 'light';
  className?: string;
  children: ReactNode;
};

export function Card({ title, actions, tone = 'default', className, children }: CardProps) {
  const classes = [styles.card, tone === 'light' && styles.light, className].filter(Boolean).join(' ');
  return (
    <section className={classes} aria-label={title}>
      {(title || actions) && (
        <div className={styles.head}>
          {title && <h2 className={styles.title}>{title}</h2>}
          {actions && <div className={styles.actions}>{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}
