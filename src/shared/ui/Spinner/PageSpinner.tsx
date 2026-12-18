'use client';

import { useTranslations } from 'next-intl';

import { Spinner } from '.';

export function PageSpinner() {
  const t = useTranslations('common');
  return <Spinner label={t('state.loading')} layout="page" />;
}
