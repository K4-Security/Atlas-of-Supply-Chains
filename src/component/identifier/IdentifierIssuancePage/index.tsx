'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';

import { PARTNER_LOGOS, ROUTES, type PartnerKey } from '@/shared/config';
import { Page } from '@/layout/Page';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';

import styles from './IdentifierIssuancePage.module.css';
import { Link } from '@/i18n/navigation';

type Issuer = { key: Extract<PartnerKey, 'godiddy' | 'gs1' | 'gleif'>; href: string };

// TODO: Replace the GS1 Korea and GLEIF placeholders with confirmed issuer pages.
const ISSUERS: Issuer[] = [
  { key: 'godiddy', href: 'https://godiddy.com' },
  { key: 'gs1', href: 'about:blank' },
  { key: 'gleif', href: 'about:blank' },
];

const STEPS = ['issue', 'add', 'verify'] as const;

export function IdentifierIssuancePage() {
  const t = useTranslations('identifier');
  const tCommon = useTranslations('common');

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
        {ISSUERS.map(({ key, href }) => {
          const provider = t(`issuance.issuers.${key}.short`);
          const name = t(`issuance.issuers.${key}.name`);
          return (
            <li key={key} className={styles.card}>
              <div className={styles.logoBox}>
                <Image
                  className={styles.logo}
                  data-logo={key}
                  {...PARTNER_LOGOS[key]}
                  alt={tCommon(`partners.${key}`)}
                  sizes="240px"
                />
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
                  aria-label={`${t('issuance.linkOf', { name, provider })} (${tCommon('action.newTab')})`}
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
