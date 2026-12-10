import type { ReactNode, Ref } from 'react';

import styles from './AuthCard.module.css';

type AuthCardProps = {
  title: string;
  titleRef?: Ref<HTMLHeadingElement>;
  description?: ReactNode;
  notice?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
};

export function AuthCard({ title, titleRef, description, notice, footer, children }: AuthCardProps) {
  return (
    <section className={styles.card} aria-labelledby="auth-card-title">
      {notice}
      <header className={styles.header}>
        <h1 id="auth-card-title" ref={titleRef} tabIndex={titleRef ? -1 : undefined} className={styles.title}>
          {title}
        </h1>
        {description && <div className={styles.description}>{description}</div>}
      </header>
      {children}
      {footer && <div className={styles.footer}>{footer}</div>}
    </section>
  );
}
