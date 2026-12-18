'use client';

import { useTranslations } from 'next-intl';

import { useIdentifierVerified, useIdentityValid } from '@/hooks/identifier';
import type { SearchCompany } from '@/schema/company';

/** Returns a function that explains why a company cannot receive a request. */
export function useRequestReason() {
  const t = useTranslations('company');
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
