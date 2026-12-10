'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { useTranslation } from 'react-i18next';

import { safeNextPath } from '@/shared/config';
import { InfoIcon } from '@/shared/ui/icons';

export function SessionNotice() {
  return (
    <Suspense fallback={null}>
      <Notice />
    </Suspense>
  );
}

function Notice() {
  const { t } = useTranslation('auth');
  const params = useSearchParams();
  if (!safeNextPath(params.get('next'))) return null;
  return (
    <p className="u-notice" role="status">
      <InfoIcon aria-hidden="true" width={20} height={20} />
      <span>{t('login.required')}</span>
    </p>
  );
}
