import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';

import { Card } from '../Card';
import { Icon, type IconName } from '../Icon';
import styles from './KpiCard.module.css';

export const KPI_TONES = ['connected', 'identifier', 'onboarding'] as const;
export type KpiTone = (typeof KPI_TONES)[number];

type KpiCardProps = {
  icon: IconName;
  tone: KpiTone;
  label: string;
  value: ReactNode;
  /** The line under the value, such as a change against an earlier time. */
  footer?: ReactNode;
};

/** One headline figure with its icon, as on the company and admin dashboards. */
export function KpiCard({ icon, tone, label, value, footer }: KpiCardProps) {
  return (
    <Card className={styles.kpi}>
      <span className={styles.icon} data-tone={tone}>
        <Icon name={icon} />
      </span>
      <div className={styles.text}>
        <p className={styles.label}>{label}</p>
        <div className={styles.value}>{value}</div>
        {footer && <p className={styles.footer}>{footer}</p>}
      </div>
    </Card>
  );
}

/** A change between two figures; compareChange in lib/dashboard builds one. */
export type KpiDelta = { direction: 'up' | 'down' | 'same'; percent: number; arrow: string };

const DELTA_MARK = '\u0000';

/**
 * Places the change figure where the translated sentence puts it, e.g. "▲ 13% vs. previous month".
 * Pass the sentence with `{delta}` set to KpiChange.mark.
 */
export function KpiChange({ template, change }: { template: string; change: KpiDelta }) {
  const t = useTranslations('common');
  const [before, after = ''] = template.split(DELTA_MARK);
  return (
    <>
      {before}
      {change.direction === 'same' ? (
        <span>{t('kpi.same')}</span>
      ) : (
        <span className={styles.delta} data-direction={change.direction}>
          <span aria-hidden="true">{change.arrow}</span>
          <span className="visually-hidden">{t(`kpi.${change.direction}`)}</span> {change.percent}%
        </span>
      )}
      {after}
    </>
  );
}
KpiChange.mark = DELTA_MARK;
