'use client';

import { useTranslation } from 'react-i18next';

import { Spinner } from '.';

export function PageSpinner() {
  const { t } = useTranslation('common');
  return <Spinner label={t('state.loading')} layout="page" />;
}
