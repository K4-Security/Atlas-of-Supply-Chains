'use client';

import { useTranslation } from 'react-i18next';

import { Alert } from '../Alert';

type FocusMissingProps = {
  id: string | null;
  rows: { id: string }[] | undefined;
};

export function FocusMissing({ id, rows }: FocusMissingProps) {
  const { t } = useTranslation('common');
  if (!id || !rows || rows.some((r) => r.id === id)) return null;
  return <Alert tone="warning">{t('focusMissing')}</Alert>;
}
