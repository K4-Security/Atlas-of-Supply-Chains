import Image from 'next/image';

import { useTranslations } from 'next-intl';
import { runtimeKey } from '@/i18n/runtimeKey';

import { PARTNER_LOGOS, type PartnerKey } from '@/shared/config';

import styles from './PartnerFooter.module.css';

const LEFT_LOGOS: readonly PartnerKey[] = ['dif', 'gleif', 'gs1'];
const RIGHT_LOGOS: readonly PartnerKey[] = ['godiddy', 'k4'];

export function PartnerFooter() {
  const t = useTranslations('common');
  const renderLogos = (logos: readonly PartnerKey[]) =>
    logos.map((key) => (
      <li key={key} className={styles.item}>
        <Image
          className={styles.logo}
          data-logo={key}
          {...PARTNER_LOGOS[key]}
          alt={t(runtimeKey(`partners.${key}`))}
          sizes="200px"
          loading="eager"
        />
      </li>
    ));
  return (
    <footer className={styles.footer}>
      <ul className={styles.logos} aria-label={t('partners.label')}>
        {renderLogos(LEFT_LOGOS)}
      </ul>
      <ul className={styles.logos} aria-label={t('partners.owner')}>
        {renderLogos(RIGHT_LOGOS)}
      </ul>
    </footer>
  );
}
