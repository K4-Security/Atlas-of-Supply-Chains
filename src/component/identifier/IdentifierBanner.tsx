'use client';

import { useTranslations } from 'next-intl';

import { ROUTES } from '@/shared/config';
import { useMeQuery } from '@/query/auth';
import { Icon } from '@/shared/ui/Icon';

import { identifierDisplay } from '@/constants/identifier';
import { Link, usePathname } from '@/i18n/navigation';

export function IdentifierBanner() {
  const t = useTranslations('identifier');
  const { data: me } = useMeQuery();
  const pathname = usePathname();
  const company = me?.company;
  const status = company && identifierDisplay(company.identifierStatus, company.validity);
  // My Company is where verification happens: the table shows each state, and a banner coming and going would shift it.
  if (!status || status === 'VERIFIED' || pathname === ROUTES.myCompany) return null;

  return (
    <p className="u-notice u-notice-warning" role="status">
      <Icon name="info" size="md" />
      <span>
        {t(`banner.${status}`)}{' '}
        <Link href={ROUTES.myCompany} className="u-link">
          {t('banner.link')}
        </Link>
      </span>
    </p>
  );
}
