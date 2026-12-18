'use client';

import { useTranslations } from 'next-intl';

import { REFERENCE_STATUS } from '@/lib/dashboard';
import type { DashboardSummary } from '@/schema/dashboard';
import styles from './ReferenceRequestStatus.module.css';

type ReferenceRequestStatusProps = { counts: DashboardSummary['references']['sent'] };

export function ReferenceRequestStatus({ counts }: ReferenceRequestStatusProps) {
  const t = useTranslations('dashboard');
  const { total, byStatus } = counts;
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);
  const summary = REFERENCE_STATUS.map((s) => `${t(`progress.status.${s}`)} ${byStatus[s]}`).join(', ');
  return (
    <div className="u-stack">
      <div className={styles.bar} role="img" aria-label={summary}>
        {REFERENCE_STATUS.map((s) =>
          byStatus[s] ? (
            <span
              key={s}
              className={styles.segment}
              data-status={s}
              style={{ width: `${(byStatus[s] / total) * 100}%` }}
            />
          ) : null,
        )}
      </div>
      <ul className={styles.list}>
        {REFERENCE_STATUS.map((s) => (
          <li key={s} className={styles.row}>
            <span className={styles.swatch} data-status={s} aria-hidden="true" />
            <span>{t(`progress.status.${s}`)}</span>
            <span className={styles.count}>{t('progress.count', { count: byStatus[s] })}</span>
            <span className={styles.percent}>{pct(byStatus[s])}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
