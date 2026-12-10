'use client';

import { ROUTES } from '@/shared/config';
import { useMeQuery } from '@/query/auth';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';

import styles from './IntroPage.module.css';

export function IntroStartLink({ label, signedInLabel }: { label: string; signedInLabel: string }) {
  const { data: me } = useMeQuery();
  const href = me ? ROUTES.dashboard : ROUTES.login;

  return (
    <ButtonLink variant="primary" size="large" arrow href={href} className={styles.start}>
      {me ? signedInLabel : label}
    </ButtonLink>
  );
}
