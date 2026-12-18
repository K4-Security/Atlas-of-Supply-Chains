'use client';

import { useTranslations } from 'next-intl';

import { useFormatDate } from '@/shared/hooks/useFormatDate';

import type { DataRequest } from '@/schema/onboarding';

export function ReturnedNote({ request }: { request: Pick<DataRequest, 'returned' | 'status'> }) {
  const t = useTranslations('onboarding');
  const formatDate = useFormatDate();
  if (!request.returned || request.status !== 'OPEN') return null;
  return (
    <p className="u-notice u-notice-warning">
      {t('returned.note', { date: formatDate(request.returned.at, true) })} · {t('returned.reasonLabel')}:{' '}
      {request.returned.reason}
    </p>
  );
}
