'use client';

import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';

import { useFormatDate } from '@/shared/hooks/useFormatDate';
import { isGone } from '@/shared/lib/errorCause';

import { Button } from '../Button';
import { ErrorState } from '../ErrorState';
import { Spinner } from '../Spinner';
import styles from './QueryState.module.css';

type QueryLike<T> = {
  data: T | undefined;
  error: unknown;
  isFetching: boolean;
  isPlaceholderData?: boolean;
  dataUpdatedAt: number;
  refetch: () => unknown;
};

type QueryStateProps<T> = {
  query: QueryLike<T>;
  ns: string;
  children: (data: T) => ReactNode;
  errorActions?: ReactNode;
  /** Shown on the first load instead of the spinner, usually a Skeleton in the shape of the content. */
  skeleton?: ReactNode;
};

/** Chooses between query content, its first-load placeholder, and a recoverable error view. */
export function QueryState<T>({ query, ns, children, errorActions, skeleton }: QueryStateProps<T>) {
  const t = useTranslations('common');
  const formatDate = useFormatDate();
  const { data, error } = query;
  const retry = () => void query.refetch();

  if (data === undefined || (error && isGone(error))) {
    return error ? (
      <ErrorState error={error} ns={ns} onRetry={retry} actions={errorActions} />
    ) : (
      (skeleton ?? <Spinner label={t('state.loading')} />)
    );
  }
  return (
    <>
      {Boolean(error) && (
        <div className={styles.stale} role="status">
          <span>{t('stale', { time: formatDate(new Date(query.dataUpdatedAt).toISOString(), true) })}</span>
          <Button variant="link" disabled={query.isFetching} onClick={retry}>
            {t(query.isFetching ? 'state.loading' : 'action.retry')}
          </Button>
        </div>
      )}
      {query.isPlaceholderData ? (
        <div className={styles.placeholder} aria-busy="true">
          {children(data)}
        </div>
      ) : (
        children(data)
      )}
    </>
  );
}
