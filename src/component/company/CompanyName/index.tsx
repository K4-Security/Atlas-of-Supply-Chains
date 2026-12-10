'use client';

import { useTranslation } from 'react-i18next';

import { isIdentityVerified, type IdentifierStatus, type IdentityValidity } from '@/constants/identifier';
import { VerifiedIcon } from '@/shared/ui/icons';
import styles from './CompanyName.module.css';

function VerifiedBadge() {
  const { t } = useTranslation('identifier');
  const label = t('status.item.PASSED');
  return (
    <span className={styles.badge} role="img" aria-label={label} title={label}>
      <VerifiedIcon width={18} height={18} aria-hidden="true" />
    </span>
  );
}

type CompanyNameProps = { name: string; identifierStatus: IdentifierStatus; validity: IdentityValidity | null };

export function CompanyName({ name, identifierStatus, validity }: CompanyNameProps) {
  return (
    <span className={styles.name}>
      <span className={styles.label} title={name}>{name}</span>
      {isIdentityVerified(identifierStatus, validity) && <VerifiedBadge />}
    </span>
  );
}
