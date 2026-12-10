'use client';

import { useRouter } from 'next/navigation';
import { Fragment, Suspense, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { Spinner } from '@/shared/ui/Spinner';

/** Scopes child state to the active route so navigation discards state from the previous page. */
export function FreshOnNavigate({ children }: { children: ReactNode }) {
  const { bfcacheId } = useRouter();
  const { t } = useTranslation('common');
  return (
    <Suspense fallback={<Spinner label={t('state.loading')} />}>
      <Fragment key={bfcacheId}>{children}</Fragment>
    </Suspense>
  );
}
