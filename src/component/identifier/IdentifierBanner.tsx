'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslation } from 'react-i18next';

import { ROUTES } from '@/shared/config';
import { useMeQuery } from '@/query/auth';
import { InfoIcon } from '@/shared/ui/icons';

import { identifierDisplay } from '@/constants/identifier';

export function IdentifierBanner() {
  const { t } = useTranslation('identifier');
  const { data: me } = useMeQuery();
  const pathname = usePathname();
  const company = me?.company;
  const status = company && identifierDisplay(company.identifierStatus, company.validity);
  if (!status || status === 'VERIFIED') return null;
  // On My Company a check started from the table shows its progress in the table; a banner popping in would push it down.
  if (status === 'VERIFYING' && pathname === ROUTES.myCompany) return null;

  return (
    <p className="u-notice u-notice-warning" role="status">
      <InfoIcon aria-hidden="true" width={20} height={20} />
      <span>
        {t(`banner.${status}`)}{' '}
        <Link href={ROUTES.myCompany} className="u-link">
          {t('banner.link')}
        </Link>
      </span>
    </p>
  );
}

export function useIdentifierVerified() {
  const { data: me } = useMeQuery();
  return me?.company?.identifierStatus === 'VERIFIED';
}

export function useIdentityValid() {
  const { data: me } = useMeQuery();
  return me?.company?.validity === 'VALID';
}
