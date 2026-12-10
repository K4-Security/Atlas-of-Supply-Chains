'use client';

import { Cell, Pie, PieChart } from 'recharts';
import { useTranslation } from 'react-i18next';

import { StateView } from '@/shared/ui/StateView';

import { SUPPLY_OVERVIEW, type SupplyOverview } from '@/constants/dashboard';
import styles from './SupplyStatusChart.module.css';

const STATUS_COLOR: Record<SupplyOverview, string> = {
  CONNECTED: 'var(--color-status-connected)',
  INDIRECT: 'var(--color-status-indirect)',
  REQUESTED: 'var(--color-status-requested)',
  REJECTED: 'var(--color-status-rejected)',
};

export function SupplyStatusChart({ counts }: { counts: Record<SupplyOverview, number> }) {
  const { t } = useTranslation(['dashboard', 'connection']);
  const total = SUPPLY_OVERVIEW.reduce((sum, s) => sum + counts[s], 0);
  const data = SUPPLY_OVERVIEW.filter((s) => counts[s] > 0).map((s) => ({ status: s, value: counts[s] }));

  if (total === 0) return <StateView title={t('status.empty')} />;

  return (
    <div className={styles.wrap}>
      <div className={styles.chart} aria-hidden="true">
        <PieChart width={144} height={144}>
          <Pie
            data={data}
            dataKey="value"
            nameKey="status"
            innerRadius={44}
            outerRadius={68}
            paddingAngle={data.length > 1 ? 2 : 0}
            stroke="none"
            isAnimationActive={false}
          >
            {data.map((d) => (
              <Cell key={d.status} fill={STATUS_COLOR[d.status]} stroke={d.status === 'REQUESTED' ? 'var(--color-pending-outline)' : undefined} />
            ))}
          </Pie>
        </PieChart>
        <span className={styles.total}>{total}</span>
      </div>
      <ul className={styles.legend}>
        <li>
          {t('status.total')} <strong>{total}</strong>
        </li>
        {SUPPLY_OVERVIEW.map((s) => (
          <li key={s}>
            <span className={styles.label}>
              <span className={styles.swatch} data-status={s} aria-hidden="true" style={{ background: STATUS_COLOR[s] }} />
              {s === 'INDIRECT' ? t('status.indirect') : t(`status.legend.${s}`)}
            </span>
            <strong>{counts[s]}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
