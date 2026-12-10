'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import styles from './Spinner.module.css';

const SLOW_MS = 5000;

type SpinnerProps = {
  label: string;
  layout?: 'block' | 'inline' | 'page';
};

export function Spinner({ label, layout = 'block' }: SpinnerProps) {
  const { t } = useTranslation('common');
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(id);
  }, []);
  return (
    <div role="status" aria-live="polite" className={styles[layout]}>
      <span className={styles.icon} aria-hidden="true" />
      <span className="visually-hidden">{label}</span>
      {slow && layout !== 'inline' && <span className={styles.slow}>{t('state.slow')}</span>}
    </div>
  );
}
