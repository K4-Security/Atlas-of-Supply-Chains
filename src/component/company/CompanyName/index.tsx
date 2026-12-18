'use client';

import { useTranslations } from 'next-intl';

import { isIdentityVerified, type IdentifierStatus, type IdentityValidity } from '@/constants/identifier';
import { Icon } from '@/shared/ui/Icon';
import styles from './CompanyName.module.css';

function VerifiedBadge() {
  const t = useTranslations('identifier');
  const label = t('status.item.PASSED');
  return (
    <span className={styles.badge} role="img" aria-label={label} title={label}>
      <Icon name="verified" size="sm" />
    </span>
  );
}

type CompanyNameProps = { name: string; identifierStatus: IdentifierStatus; validity: IdentityValidity | null };

export function CompanyName({ name, identifierStatus, validity }: CompanyNameProps) {
  return (
    <span className={styles.name}>
      <span className={styles.label} title={name}>
        {name}
      </span>
      {isIdentityVerified(identifierStatus, validity) && <VerifiedBadge />}
    </span>
  );
}
