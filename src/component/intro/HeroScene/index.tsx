import { useTranslations } from 'next-intl';
import { runtimeKey } from '@/i18n/runtimeKey';

import { Icon } from '@/shared/ui/Icon';

import { HERO_CHAINS, HERO_VIEWBOX, heroNetwork, heroTiers } from './config';
import { HeroBranches } from './HeroBranches';
import styles from './HeroScene.module.css';

/** A chain's short mark (A, B, …), drawn upright and pre-flipped for panels the stylesheet mirrors. */
function NodeMark({ mark }: { mark: string }) {
  return (
    <>
      <text className={`${styles.mark} ${styles.upright}`} textAnchor="middle" dominantBaseline="central">
        {mark}
      </text>
      <text
        className={`${styles.mark} ${styles.flipped}`}
        textAnchor="middle"
        dominantBaseline="central"
        transform="scale(-1 1)"
      >
        {mark}
      </text>
    </>
  );
}

export function HeroScene() {
  const t = useTranslations('intro');
  return (
    <div className={styles.scene}>
      <HeroBranches />
      <div className={styles.hub} data-hub>
        <span className={styles.hubMark} aria-hidden="true">
          <Icon name="company" size="xl" />
        </span>
        <span className="visually-hidden">{t('scene.hub.name')}</span>
      </div>
      <ul className={styles.chains} aria-label={t('scene.label')}>
        {HERO_CHAINS.map(({ id, accent, shape }, i) => {
          const { tier1, tier2, tier3, links } = heroNetwork(shape);
          const mark = t(runtimeKey(`scene.chains.${id}.mark`));
          const tiers = t.raw(runtimeKey(`scene.chains.${id}.tiers`)) as string[];
          return (
            <li key={id} className={styles.chain} data-chain={accent} style={{ animationDelay: `${0.2 + i * 0.12}s` }}>
              <span className={styles.title}>{t(runtimeKey(`scene.chains.${id}.title`))}</span>
              <div className={styles.orbit}>
                <svg className={styles.network} viewBox={HERO_VIEWBOX} aria-hidden="true" focusable="false">
                  {links.map((d) => (
                    <path key={d} className={styles.link} d={d} />
                  ))}
                  {links.map((d, j) => (
                    <path
                      key={d}
                      className={styles.flow}
                      d={d}
                      pathLength={100}
                      style={{ animationDelay: `${(i * 0.7 + j * 0.5) % 3.6}s` }}
                    />
                  ))}
                  {tier3.map((p) => (
                    <circle key={p.y} className={styles.node3} cx={p.x} cy={p.y} r="6" />
                  ))}
                  {tier2.map((p) => (
                    <g key={p.y} className={styles.node2} transform={`translate(${p.x} ${p.y})`}>
                      <circle r="12" />
                      <path className={styles.upright} d="M-5 0l3.5 4L5 -4" />
                      <path className={styles.flipped} d="M-5 0l3.5 4L5 -4" transform="scale(-1 1)" />
                    </g>
                  ))}
                  <g transform={`translate(${tier1.x} ${tier1.y})`}>
                    <circle className={styles.node1Halo} r="27" />
                    <circle className={styles.node1Core} r="20" data-tier="1" />
                    <NodeMark mark={mark} />
                  </g>
                </svg>
              </div>
              <ol className={styles.tiers}>
                {heroTiers(shape).map((n, j) => (
                  <li key={n} className={styles.tier} data-level={n}>
                    <span className={styles.tierLabel}>{t('scene.tier', { n })}</span>
                    <span className={styles.tierItem}>{tiers[j]}</span>
                  </li>
                ))}
              </ol>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
