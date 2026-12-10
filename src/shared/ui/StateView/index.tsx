import type { ReactNode } from 'react';

import styles from './StateView.module.css';

type StateViewProps = {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  tone?: 'neutral' | 'danger';
  layout?: 'block' | 'page';
  icon?: ReactNode;
};

export function StateView({ title, description, actions, tone = 'neutral', layout = 'block', icon }: StateViewProps) {
  const Title = layout === 'page' ? 'h1' : 'p';
  return (
    <div className={`${styles.view} ${styles[layout]}`} data-tone={tone} role={tone === 'danger' ? 'alert' : undefined}>
      {icon && (
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
      )}
      <Title className={styles.title}>{title}</Title>
      {description && <p className={styles.description}>{description}</p>}
      {actions && <div className={styles.actions}>{actions}</div>}
    </div>
  );
}
