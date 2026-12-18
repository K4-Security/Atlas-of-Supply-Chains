'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';

import { ROUTES, withQuery } from '@/shared/config';
import { SupplyNetworkGraph } from '@/component/network/SupplyNetworkGraph';
import { useDashboardSummaryQuery } from '@/query/dashboard';
import { useDataRequestsPageQuery } from '@/query/onboarding';
import { useSupplyNetworkQuery } from '@/query/network';
import { useFormatDate } from '@/shared/hooks/useFormatDate';
import { Page } from '@/layout/Page';
import { ResponsiveGrid } from '@/shared/ui/ResponsiveGrid';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import { Card } from '@/shared/ui/Card';
import { QueryState } from '@/shared/ui/QueryState';
import { Skeleton } from '@/shared/ui/Skeleton';
import { Spinner } from '@/shared/ui/Spinner';
import { StateView } from '@/shared/ui/StateView';
import { Tabs } from '@/shared/ui/Tabs';
import { Select } from '@/shared/ui/Select';
import type { IconName } from '@/shared/ui/Icon';
import { KpiCard, KpiChange, type KpiTone } from '@/shared/ui/KpiCard';

import { DASHBOARD_PERIODS, KPI_KEYS, type DashboardPeriod } from '@/constants/dashboard';
import { compareChange } from '@/lib/dashboard';
import { ReferenceRequestStatus } from '../ReferenceRequestStatus';
import { CARD_LIMIT, PartnerDataCards } from '../PartnerDataCards';
import { SupplyStatusChart } from '../SupplyStatusChart';
import styles from './DashboardPage.module.css';

const PARTNER_TABS = ['requestedByMe', 'requestedFromMe'] as const;
type PartnerTab = (typeof PARTNER_TABS)[number];
const PROGRESS_TABS = ['sent', 'received'] as const;
type ProgressTab = (typeof PROGRESS_TABS)[number];

const OPEN_CARDS_QUERY = new URLSearchParams({
  tab: 'open',
  sort: 'actionRequired',
  page: '0',
  pageSize: String(CARD_LIMIT),
}).toString();

const KPI_META = {
  connected: { icon: 'link', tone: 'connected' },
  verified: { icon: 'shieldCheck', tone: 'identifier' },
  onboardingDone: { icon: 'database', tone: 'onboarding' },
} as const satisfies Record<(typeof KPI_KEYS)[number], { icon: IconName; tone: KpiTone }>;

export function DashboardPage() {
  const t = useTranslations('dashboard');
  const tCommon = useTranslations('common');
  const tNetwork = useTranslations('network');
  const [period, setPeriod] = useState<DashboardPeriod>('6m');
  const [partnerTab, setPartnerTab] = useState<PartnerTab>('requestedByMe');
  const [progressTab, setProgressTab] = useState<ProgressTab>('sent');
  const href = (path: string) => path;
  const summary = useDashboardSummaryQuery(period);
  const formatDate = useFormatDate();
  const network = useSupplyNetworkQuery();
  const partnerRequests = useDataRequestsPageQuery(
    partnerTab === 'requestedByMe' ? 'sent' : 'received',
    OPEN_CARDS_QUERY,
  );
  const moreCount = (partnerRequests.data?.total ?? 0) - CARD_LIMIT;

  return (
    <Page
      title={t('title')}
      description={t('description')}
      actions={
        <div className={styles.period}>
          {summary.data && (
            <span className="u-small u-muted">
              {t('updatedAt', { time: formatDate(summary.data.updatedAt, true) })}
            </span>
          )}
          <Select
            label={t('period.label')}
            hideLabel
            options={DASHBOARD_PERIODS.map((p) => ({ value: p, label: t(`period.${p}`) }))}
            value={period}
            onChange={(e) => setPeriod(e.target.value as DashboardPeriod)}
          />
        </div>
      }
    >
      <Card
        title={network.data ? tNetwork('heading', { company: network.data.me.name }) : t('network.title')}
        className={styles.network}
        actions={
          <ButtonLink variant="link" arrow href={href(ROUTES.network)}>
            {t('network.open')}
          </ButtonLink>
        }
      >
        <QueryState query={network} ns="dashboard" skeleton={<Skeleton variant="block" height={320} />}>
          {(data) => <SupplyNetworkGraph network={data} size="compact" />}
        </QueryState>
      </Card>

      <ResponsiveGrid variant="kpi">
        {KPI_KEYS.map((key) => {
          const kpi = summary.data?.kpi[key];
          const change = kpi && compareChange(kpi.previous + kpi.change, kpi.previous);
          return (
            <KpiCard
              key={key}
              icon={KPI_META[key].icon}
              tone={KPI_META[key].tone}
              label={t(`kpi.${key}`)}
              value={
                kpi ? kpi.value : summary.isPending ? <Spinner label={tCommon('state.loading')} layout="inline" /> : '—'
              }
              footer={
                change ? (
                  <KpiChange template={t('kpi.changeLine', { delta: KpiChange.mark })} change={change} />
                ) : (
                  summary.isError && t('kpi.failed')
                )
              }
            />
          );
        })}
      </ResponsiveGrid>

      <div className={styles.overview}>
        <Card title={t('status.title')} className={styles.status}>
          <QueryState query={summary} ns="dashboard" skeleton={<Skeleton variant="block" height={200} />}>
            {(data) => <SupplyStatusChart counts={data.supplyStatus} />}
          </QueryState>
        </Card>
        <Card
          title={t('progress.title')}
          className={styles.progress}
          actions={
            <ButtonLink
              variant="link"
              arrow
              href={href(withQuery(progressTab === 'sent' ? ROUTES.dataRequest : ROUTES.dataReceived, { period }))}
              aria-label={t(`progress.link.${progressTab}`)}
            >
              {t('viewAll')}
            </ButtonLink>
          }
        >
          <Tabs
            label={t('progress.title')}
            items={PROGRESS_TABS.map((tab) => ({ value: tab, label: t(`progress.tab.${tab}`) }))}
            value={progressTab}
            onChange={setProgressTab}
          >
            <QueryState query={summary} ns="dashboard" skeleton={<Skeleton variant="block" height={200} />}>
              {(data) =>
                data.references[progressTab].total > 0 ? (
                  <ReferenceRequestStatus counts={data.references[progressTab]} />
                ) : (
                  <StateView
                    title={t(`progress.empty.${progressTab}`)}
                    description={t(`progress.hintEmpty.${progressTab}`)}
                    actions={
                      progressTab === 'sent' && (
                        <ButtonLink href={href(ROUTES.dataRequest)}>{t('progress.action.sent')}</ButtonLink>
                      )
                    }
                  />
                )
              }
            </QueryState>
          </Tabs>
        </Card>
      </div>
      <Card className={styles.partner}>
        <Tabs
          label={t('partnerData.title')}
          variant="segmented"
          lead={
            <div className="u-stack-xs">
              <span className="u-inline">
                <h2 className="u-title">{t('partnerData.title')}</h2>
                <ButtonLink
                  variant="link"
                  arrow
                  href={href(partnerTab === 'requestedByMe' ? ROUTES.dataRequest : ROUTES.dataReceived)}
                >
                  {t(moreCount > 0 ? 'partnerData.more' : 'partnerData.viewAll', { count: moreCount })}
                </ButtonLink>
              </span>
              <p className="u-small u-muted">{t(`partnerData.hint.${partnerTab}`)}</p>
            </div>
          }
          items={PARTNER_TABS.map((tab) => ({ value: tab, label: t(`partnerData.${tab}`) }))}
          value={partnerTab}
          onChange={setPartnerTab}
        >
          <PartnerDataCards tab={partnerTab} query={partnerRequests} />
        </Tabs>
      </Card>
    </Page>
  );
}
