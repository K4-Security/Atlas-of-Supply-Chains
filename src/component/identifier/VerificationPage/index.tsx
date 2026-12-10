'use client';

import { useTranslation } from 'react-i18next';

import { useIdentifierResultQuery } from '@/query/identifier';
import { QueryState } from '@/shared/ui/QueryState';
import { Skeleton } from '@/shared/ui/Skeleton';

import { identifierDisplay } from '@/constants/identifier';
import type { IdentifierResult } from '@/schema/identifier';
import { IdentityTable } from '../IdentityTable';
import { IdentifierStatusChip } from '../IdentifierStatusChip';

export { IdentifierHistoryTable } from './IdentifierHistoryTable';

const summaryKey = ({ status, validity }: IdentifierResult) => identifierDisplay(status, validity);

export function IdentityVerification() {
  const { t } = useTranslation(['identifier', 'common']);
  const identifiers = useIdentifierResultQuery();
  return (
    <QueryState query={identifiers} ns="identifier" skeleton={<Skeleton variant="table" rows={4} columns={5} />}>
      {(result) => (
        <div className="u-stack">
          <p className="u-inline" role="status">
            <IdentifierStatusChip status={result.status} validity={result.validity} />
            <span>{t(`summary.${summaryKey(result)}`)}</span>
          </p>
          <IdentityTable result={result} />
        </div>
      )}
    </QueryState>
  );
}
