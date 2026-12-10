'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';

import { ROUTES } from '@/shared/config';
import { Page } from '@/layout/Page';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';

import styles from './IdentifierIssuancePage.module.css';

type IssuerKey = 'godiddy' | 'gs1' | 'gleif';
type Issuer = { key: IssuerKey; src: string; width: number; height: number; href: string };

// TODO: Replace the GS1 Korea and GLEIF placeholders with confirmed issuer pages.
const ISSUERS: Issuer[] = [
  { key: 'godiddy', src: '/logos/godiddy.svg', width: 200, height: 56, href: 'https://godiddy.com' },
  { key: 'gs1', src: '/logos/gs1-korea.png', width: 95, height: 59, href: 'about:blank' },
  { key: 'gleif', src: '/logos/gleif.png', width: 200, height: 201, href: 'about:blank' },
];

const STEPS = ['issue', 'add', 'verify'] as const;

export function IdentifierIssuancePage() {
  const { t } = useTranslation(['identifier', 'common']);

  return (
    <Page title={t('issuance.title')} description={t('issuance.description')}>
      <ol className={styles.steps} aria-label={t('issuance.steps.label')}>
        {STEPS.map((step, index) => (
          <li key={step} className={styles.step}>
            <span className={styles.stepNumber} aria-hidden="true">
              {index + 1}
            </span>
            <span className={styles.stepText}>
              <strong>{t(`issuance.steps.${step}.title`)}</strong>
              <span className="u-small u-muted">
                {step === 'add' ? (
                  <>
                    {t('issuance.steps.add.before')}{' '}
                    <Link href={ROUTES.myCompany} className="u-link">
                      {t('issuance.manage')}
                    </Link>
                  </>
                ) : (
                  t(`issuance.steps.${step}.body`)
                )}
              </span>
            </span>
          </li>
        ))}
      </ol>

      <ul className={styles.grid}>
        {ISSUERS.map(({ key, src, width, height, href }) => {
          const provider = t(`issuance.issuers.${key}.short`);
          const name = t(`issuance.issuers.${key}.name`);
          return (
            <li key={key} className={styles.card}>
              <div className={styles.logoBox}>
                <Image className={styles.logo} data-logo={key} src={src} alt={t(`partners.${key}`, { ns: 'common' })} width={width} height={height} sizes="240px" />
              </div>
              <div className={styles.body}>
                <h2 className={styles.name}>{name}</h2>
                <p className={styles.full}>{t(`issuance.issuers.${key}.full`)}</p>
                <p className={styles.text}>{t(`issuance.issuers.${key}.body`)}</p>
              </div>
              <div className={styles.actions}>
                <ButtonLink
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="secondary"
                  fullWidth
                  aria-label={`${t('issuance.linkOf', { name, provider })} (${t('action.newTab', { ns: 'common' })})`}
                >
                  {t('issuance.link', { provider })}
                </ButtonLink>
              </div>
            </li>
          );
        })}
      </ul>
    </Page>
  );
}
