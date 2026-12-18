'use client';

import { useTranslations } from 'next-intl';

import { supplyStatusPresentation } from '@/lib/connection/tones';
import { IdentifierStatusChip } from '@/component/identifier/IdentifierStatusChip';
import { StatusChip } from '@/shared/ui/StatusChip';

import type { SearchCompany } from '@/schema/company';

export function IdentifierCell({ row }: { row: SearchCompany }) {
  return <IdentifierStatusChip status={row.identifierStatus} validity={row.validity} />;
}

export function RelationCell({ row }: { row: Pick<SearchCompany, 'relation' | 'disconnected'> }) {
  const t = useTranslations('company');
  const tConnection = useTranslations('connection');
  const status = supplyStatusPresentation(row.relation === 'NONE' ? 'NOT_CONNECTED' : row.relation, row.disconnected);
  return (
    <StatusChip tone={status.tone}>
      {row.relation === 'NONE' ? t('search.relation.NONE') : tConnection(status.label)}
    </StatusChip>
  );
}
