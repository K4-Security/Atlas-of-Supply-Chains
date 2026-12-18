'use client';

import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';

import { StateView } from '@/shared/ui/StateView';

import { SUPPLY_OVERVIEW, type SupplyOverview } from '@/constants/dashboard';
import styles from './SupplyStatusChart.module.css';

const StatusDonut = dynamic(() => import('./StatusDonut').then((mod) => mod.StatusDonut).catch(() => () => null));

const STATUS_COLOR: Record<SupplyOverview, string> = {
  CONNECTED: 'var(--color-status-connected)',
  INDIRECT: 'var(--color-status-indirect)',
  REQUESTED: 'var(--color-status-requested)',
  REJECTED: 'var(--color-status-rejected)',
};

export function SupplyStatusChart({ counts }: { counts: Record<SupplyOverview, number> }) {
  const t = useTranslations('dashboard');
  const total = SUPPLY_OVERVIEW.reduce((sum, s) => sum + counts[s], 0);
  const data = SUPPLY_OVERVIEW.filter((s) => counts[s] > 0).map((s) => ({ status: s, value: counts[s] }));

  if (total === 0) return <StateView title={t('status.empty')} />;

  return (
    <div className={styles.wrap}>
      <div className={styles.chart} aria-hidden="true">
        <StatusDonut data={data} colors={STATUS_COLOR} />
        <span className={styles.total}>{total}</span>
      </div>
      <ul className={styles.legend}>
        <li>
          {t('status.total')} <strong>{total}</strong>
        </li>
        {SUPPLY_OVERVIEW.map((s) => (
          <li key={s}>
            <span className={styles.label}>
              <span
                className={styles.swatch}
                data-status={s}
                aria-hidden="true"
                style={{ background: STATUS_COLOR[s] }}
              />
              {s === 'INDIRECT' ? t('status.indirect') : t(`status.legend.${s}`)}
            </span>
            <strong>{counts[s]}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
