import { ApiError } from '@/shared/api/client';

/** Presentation categories for request failures used by shared error UI. */
export type ErrorCause =
  | 'offline'
  | 'network'
  | 'timeout'
  | 'server'
  | 'response'
  | 'expired'
  | 'forbidden'
  | 'notFound'
  | 'unknown';

/** Maps an API or browser failure to a category used by error views. */
export const errorCause = (error: unknown): ErrorCause => {
  if (!(error instanceof ApiError)) return 'unknown';
  if (error.kind === 'network') return typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'network';
  if (error.kind === 'timeout') return 'timeout';
  if (error.kind === 'validation') return 'response';
  const status = error.status ?? 0;
  if (status === 401) return 'expired';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'notFound';
  if (status === 408 || status === 504) return 'timeout';
  return status >= 500 || status === 429 ? 'server' : 'unknown';
};

const TRANSIENT: ErrorCause[] = ['offline', 'network', 'timeout', 'server'];

/** Reports whether the failure can be retried without changing the input. */
export const isTransient = (error: unknown) => TRANSIENT.includes(errorCause(error));

/** Reports whether a persistent error should prevent another submission. */
export const blocksSubmit = (error: unknown) => Boolean(error) && !isTransient(error);

/** Reports whether the failure means the selected resource is no longer available to the caller. */
export const isGone = (error: unknown) => ['notFound', 'forbidden', 'expired'].includes(errorCause(error));
