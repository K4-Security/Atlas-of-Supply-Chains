import { useTranslations } from 'next-intl';

import type { DashboardPeriod } from '@/constants/dashboard';
import { compareChange } from '@/lib/dashboard';
import { useAdminSummaryQuery } from '@/query/admin';
import type { AdminSummary } from '@/schema/admin';
import { KpiCard, KpiChange } from '@/shared/ui/KpiCard';
import { QueryState } from '@/shared/ui/QueryState';
import { ResponsiveGrid } from '@/shared/ui/ResponsiveGrid';
import { Skeleton } from '@/shared/ui/Skeleton';

const MONTHS: Record<DashboardPeriod, number> = { '6m': 6, '3m': 3, '1m': 1 };

/** Current totals over every registered company, compared with the start of the chosen period; map filters never change them. */
export function AdminKpis({ period }: { period: DashboardPeriod }) {
  const summary = useAdminSummaryQuery(period);
  return (
    <QueryState query={summary} ns="admin" skeleton={<Skeleton variant="block" height={120} />}>
      {(data) => <Cards data={data} />}
    </QueryState>
  );
}

function Cards({ data: { period, totals: stats, changes: change } }: { data: AdminSummary }) {
  const t = useTranslations('admin');
  const tDashboard = useTranslations('dashboard');
  const months = MONTHS[period];
  const changeLine = (current: number, previous: number) => (
    <KpiChange
      template={t('kpi.changeLine', { months, delta: KpiChange.mark })}
      change={compareChange(current, previous)}
    />
  );

  return (
    <ResponsiveGrid variant="kpi">
      <KpiCard
        icon="company"
        tone="identifier"
        label={t('kpi.total')}
        value={t('kpi.companies', { count: stats.total })}
        footer={changeLine(stats.total, stats.total - change.joined)}
      />
      <KpiCard
        icon="link"
        tone="connected"
        label={t('kpi.connected')}
        value={t('kpi.companies', { count: stats.connected })}
        footer={<>{changeLine(stats.connected, stats.connected - change.connected)}</>}
      />
      <KpiCard
        icon="connect"
        tone="onboarding"
        label={t('kpi.pending')}
        value={t('kpi.requests', { count: stats.pendingRequests })}
        footer={t('kpi.newRequests', { period: tDashboard(`period.${period}`), count: change.requested })}
      />
    </ResponsiveGrid>
  );
}
