'use client';

import { useTranslation } from 'react-i18next';

import { supplyStatusPresentation } from '@/lib/connection/tones';
import { IdentifierStatusChip } from '@/component/identifier/IdentifierStatusChip';
import { useIdentityValid, useIdentifierVerified } from '@/component/identifier/IdentifierBanner';
import { StatusChip } from '@/shared/ui/StatusChip';

import type { SearchCompany } from '@/schema/company';


export function IdentifierCell({ row }: { row: SearchCompany }) {
  return <IdentifierStatusChip status={row.identifierStatus} validity={row.validity} />;
}

export function RelationCell({ row }: { row: Pick<SearchCompany, 'relation' | 'disconnected'> }) {
  const { t } = useTranslation(['company', 'connection']);
  const status = supplyStatusPresentation(row.relation === 'NONE' ? 'NOT_CONNECTED' : row.relation, row.disconnected);
  return <StatusChip tone={status.tone}>{t(row.relation === 'NONE' ? 'search.relation.NONE' : status.label)}</StatusChip>;
}

/** Returns a function that explains why a company cannot receive a request. */
export function useRequestReason() {
  const { t } = useTranslation('company');
  const identifierVerified = useIdentifierVerified();
  const identityValid = useIdentityValid();
  return (row: Pick<SearchCompany, 'identifierStatus' | 'validity'>) =>
    !identifierVerified
      ? t('search.reason.ownVerificationRequired')
      : !identityValid
        ? t('search.reason.ourExpired')
        : row.identifierStatus !== 'VERIFIED'
          ? t('search.reason.partnerVerificationRequired')
          : row.validity !== 'VALID'
            ? t('search.reason.partnerExpired')
            : null;
}
