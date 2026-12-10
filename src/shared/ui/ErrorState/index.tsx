'use client';

import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { ApiError } from '@/shared/api/client';
import { errorCause, isTransient } from '@/shared/lib/errorCause';

import { Button } from '../Button';
import { AlertIcon } from '../icons';
import { StateView } from '../StateView';

type ErrorStateProps = {
  error: unknown;
  ns: string;
  onRetry?: () => void;
  actions?: ReactNode;
  layout?: 'block' | 'page';
};

export function ErrorState({ error, ns, onRetry, actions, layout = 'block' }: ErrorStateProps) {
  const { t } = useTranslation('common');
  const cause = errorCause(error);
  const code = error instanceof ApiError ? error.code : null;
  const retryable = onRetry && (isTransient(error) || cause === 'response' || cause === 'unknown' || !actions);
  return (
    <StateView
      tone="danger"
      layout={layout}
      icon={<AlertIcon />}
      title={t([`${ns}:error.${code}`, `common:error.${code}`, `common:errorState.${cause}.title`])}
      description={t(`errorState.${cause}.description`)}
      actions={
        (retryable || actions) && (
          <>
            {actions}
            {retryable && (
              <Button variant="secondary" onClick={onRetry}>
                {t('action.retry')}
              </Button>
            )}
          </>
        )
      }
    />
  );
}
