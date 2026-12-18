import Image from 'next/image';

import { useTranslations } from 'next-intl';
import { runtimeKey } from '@/i18n/runtimeKey';
import { INTRO_ART } from '@/shared/config';
import { Icon, type IconName } from '@/shared/ui/Icon';

import { HeroScene } from '../HeroScene';
import { IntroStartLink } from './IntroStartLink';
import styles from './IntroPage.module.css';

const PARTS = Object.keys(INTRO_ART) as (keyof typeof INTRO_ART)[];
const JOURNEY: { key: 'join' | 'use'; steps: { n: number; icon: IconName }[] }[] = [
  {
    key: 'join',
    steps: [
      { n: 1, icon: 'profile' },
      { n: 2, icon: 'shieldCheck' },
    ],
  },
  {
    key: 'use',
    steps: [
      { n: 3, icon: 'identify' },
      { n: 4, icon: 'connect' },
      { n: 5, icon: 'database' },
    ],
  },
];

export function IntroPage() {
  const t = useTranslations('intro');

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
            <p className={styles.eyebrow}>{t('hero.eyebrow')}</p>
            <h2 id="intro-core" className={styles.heroTitle} lang="en">
              {t('hero.slogan')}
            </h2>
            <p className={styles.heroSub} lang="en">
              {t('hero.sloganSub')}
            </p>
          </div>
          <HeroScene />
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
            {PARTS.map((key) => (
              <li key={key} className={styles.card}>
                <Image
                  className={styles.cardArt}
                  src={INTRO_ART[key]}
                  alt=""
                  width={720}
                  height={560}
                  loading="eager"
                  unoptimized
                />
                <div className={styles.cardText}>
                  <h3 className="u-title">{t(`parts.${key}.title`)}</h3>
                  <p className="u-small u-muted">{t(`parts.${key}.body`)}</p>
                  <ul className={styles.tags}>
                    {(t.raw(`parts.${key}.tags`) as string[]).map((tag) => (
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
              {steps.map(({ n, icon }) => (
                <li key={n} className={styles.step}>
                  <span className={styles.stepIcon} aria-hidden="true">
                    <Icon name={icon} size="2xl" />
                  </span>
                  <span className={styles.stepLabel}>{t('journey.stepLabel', { n })}</span>
                  <h4 className="u-title">{t(runtimeKey(`journey.step.${n}.title`))}</h4>
                  <p className="u-small u-muted">{t(runtimeKey(`journey.step.${n}.body`))}</p>
                  <span className={styles.stepArrow} aria-hidden="true">
                    <Icon name="chevronRight" />
                    <Icon name="chevronRight" />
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
