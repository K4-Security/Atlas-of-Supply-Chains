'use client';

import { useIdentifierResultQuery } from '@/query/identifier';
import { QueryState } from '@/shared/ui/QueryState';
import { Skeleton } from '@/shared/ui/Skeleton';

import { IdentityTable } from '../IdentityTable';

export { IdentifierHistoryTable } from './IdentifierHistoryTable';

/** The registered identifiers table; each row carries its own status, so there is no summary above it. */
export function IdentityVerification() {
  const identifiers = useIdentifierResultQuery();
  return (
    <QueryState query={identifiers} ns="identifier" skeleton={<Skeleton variant="table" rows={4} columns={5} />}>
      {(result) => <IdentityTable result={result} />}
    </QueryState>
  );
}
