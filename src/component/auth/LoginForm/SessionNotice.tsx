'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { useTranslations } from 'next-intl';

import { safeNextPath } from '@/shared/config';
import { Icon } from '@/shared/ui/Icon';

export function SessionNotice() {
  return (
    <Suspense fallback={null}>
      <Notice />
    </Suspense>
  );
}

function Notice() {
  const t = useTranslations('auth');
  const params = useSearchParams();
  if (!safeNextPath(params.get('next'))) return null;
  return (
    <p className="u-notice" role="status">
      <Icon name="info" size="md" />
      <span>{t('login.required')}</span>
    </p>
  );
}
