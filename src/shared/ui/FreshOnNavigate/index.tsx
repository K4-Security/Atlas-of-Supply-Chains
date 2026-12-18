'use client';

import { Fragment, Suspense, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';

import { Spinner } from '@/shared/ui/Spinner';
import { useRouter } from '@/i18n/navigation';

/** Scopes child state to the active route so navigation discards state from the previous page. */
export function FreshOnNavigate({ children }: { children: ReactNode }) {
  const { bfcacheId } = useRouter();
  const t = useTranslations('common');
  return (
    <Suspense fallback={<Spinner label={t('state.loading')} />}>
      <Fragment key={bfcacheId}>{children}</Fragment>
    </Suspense>
  );
}
