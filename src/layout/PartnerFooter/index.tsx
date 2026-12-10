import Image from 'next/image';

import { fixedT } from '@/i18n/config';

import styles from './PartnerFooter.module.css';

type Logo = { key: string; src: string; width: number; height: number };

const LEFT_LOGOS: Logo[] = [
  { key: 'dif', src: '/logos/dif.png', width: 667, height: 226 },
  { key: 'gleif', src: '/logos/gleif.png', width: 200, height: 201 },
  { key: 'gs1', src: '/logos/gs1-korea.png', width: 95, height: 59 },
];

const RIGHT_LOGOS: Logo[] = [
  { key: 'godiddy', src: '/logos/godiddy.svg', width: 200, height: 56 },
  { key: 'k4', src: '/logos/k4security.png', width: 798, height: 202 },
];

export function PartnerFooter() {
  const t = fixedT('common');
  const renderLogos = (logos: Logo[]) =>
    logos.map(({ key, src, width, height }) => (
      <li key={key} className={styles.item}>
        <Image className={styles.logo} data-logo={key} src={src} alt={t(`partners.${key}`)} width={width} height={height} sizes="200px" loading="eager" />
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
