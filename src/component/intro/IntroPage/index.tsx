import Image from 'next/image';
import type { ComponentType, SVGProps } from 'react';

import { fixedT } from '@/i18n/config';
import { ChevronRightIcon, ConnectIcon, DatabaseIcon, IdentifyIcon, ProfileIcon, ShieldCheckIcon } from '@/shared/ui/icons';

import { HeroScene } from '../HeroScene';
import { IntroStartLink } from './IntroStartLink';
import styles from './IntroPage.module.css';

const PARTS = [
  { key: 'identity', src: '/intro/identity.svg' },
  { key: 'network', src: '/intro/network.svg' },
  { key: 'data', src: '/intro/data.svg' },
] as const;
type Icon = ComponentType<SVGProps<SVGSVGElement>>;
const JOURNEY: { key: 'join' | 'use'; steps: { n: number; Icon: Icon }[] }[] = [
  { key: 'join', steps: [{ n: 1, Icon: ProfileIcon }, { n: 2, Icon: ShieldCheckIcon }] },
  { key: 'use', steps: [{ n: 3, Icon: IdentifyIcon }, { n: 4, Icon: ConnectIcon }, { n: 5, Icon: DatabaseIcon }] },
];

export function IntroPage() {
  const t = fixedT('intro');

  return (
    <>
      <section className={styles.head} aria-labelledby="intro-title">
        <div>
          <h1 id="intro-title" className={styles.headline}>
            {t('hero.title')}
          </h1>
          <p className={styles.lead}>{t('hero.lead')}</p>
        </div>
        <IntroStartLink label={t('hero.start')} signedInLabel={t('hero.startSignedIn')} />
      </section>

      <section className={styles.hero} aria-labelledby="intro-core">
        <div className={styles.heroInner}>
          <div>
            <p className={styles.eyebrow}>
              {t('hero.eyebrow')}
            </p>
            <h2 id="intro-core" className={styles.heroTitle} lang="en">
              {t('hero.slogan')}
            </h2>
            <p className={styles.heroSub} lang="en">
              {t('hero.sloganSub')}
            </p>
          </div>
          <HeroScene t={t} />
        </div>
      </section>

      <section className={styles.parts} aria-labelledby="intro-parts">
        <div className={styles.partsInner}>
          <div>
            <p className={styles.partsName}>{t('parts.name')}</p>
            <h2 id="intro-parts" className={styles.partsTitle}>
              {t('parts.title')}
            </h2>
            <p className="u-muted">{t('parts.lead')}</p>
          </div>
          <ul className={styles.cards} tabIndex={0} aria-labelledby="intro-parts">
            {PARTS.map(({ key, src }) => (
              <li key={key} className={styles.card}>
                <Image className={styles.cardArt} src={src} alt="" width={720} height={560} loading="eager" unoptimized />
                <div className={styles.cardText}>
                  <h3 className="u-title">{t(`parts.${key}.title`)}</h3>
                  <p className="u-small u-muted">{t(`parts.${key}.body`)}</p>
                  <ul className={styles.tags}>
                    {(t(`parts.${key}.tags`, { returnObjects: true }) as string[]).map((tag) => (
                      <li key={tag}>{tag}</li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="intro-journey">
        <h2 id="intro-journey" className={styles.sectionTitle}>
          {t('journey.title')}
        </h2>
        {JOURNEY.map(({ key, steps }) => (
          <div key={key} className={styles.group}>
            <h3 className={styles.groupTitle}>{t(`journey.${key}`)}</h3>
            <ol className={styles.steps} start={steps[0].n}>
              {steps.map(({ n, Icon }) => (
                <li key={n} className={styles.step}>
                  <span className={styles.stepIcon} aria-hidden="true">
                    <Icon width={52} height={52} />
                  </span>
                  <span className={styles.stepLabel}>{t('journey.stepLabel', { n })}</span>
                  <h4 className="u-title">{t(`journey.step.${n}.title`)}</h4>
                  <p className="u-small u-muted">{t(`journey.step.${n}.body`)}</p>
                  <span className={styles.stepArrow} aria-hidden="true">
                    <ChevronRightIcon width={22} height={22} />
                    <ChevronRightIcon width={22} height={22} />
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </section>
    </>
  );
}
