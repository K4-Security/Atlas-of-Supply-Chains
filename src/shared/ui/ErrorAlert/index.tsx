'use client';

import { useTranslations } from 'next-intl';
import { firstKey } from '@/i18n/runtimeKey';

import { ApiError } from '@/shared/api/client';
import { errorCause } from '@/shared/lib/errorCause';

import { Alert } from '../Alert';

type ErrorAlertProps = {
  error: unknown;
  ns: string;
};

export function ErrorAlert({ error, ns }: ErrorAlertProps) {
  const t = useTranslations();
  if (!error) return null;
  const code = error instanceof ApiError ? error.code : null;
  return (
    <Alert tone="danger">
      {t(firstKey(t, [`${ns}.error.${code}`, `common.error.${code}`, `common.submitError.${errorCause(error)}`]))}
    </Alert>
  );
}
