'use client';

import { useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';

import styles from './OfflineBanner.module.css';

const subscribe = (onChange: () => void) => {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
};

export function OfflineBanner() {
  const { t } = useTranslation('common');
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  return (
    <div role="status" className={online ? undefined : styles.banner}>
      {online ? null : t('offlineBanner')}
    </div>
  );
}
