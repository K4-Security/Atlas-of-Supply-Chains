'use client';

import { useTranslations } from 'next-intl';

import { ROUTE_VIEWS } from '@/shared/config';
import { useViewParam } from '@/shared/hooks/useViewParam';
import { Page } from '@/layout/Page';
import { Tabs } from '@/shared/ui/Tabs';

import { ReceivedDataRequestsPanel } from '../DataSubmissionPage';
import { SentDataRequestsPanel } from '../DataVerificationPage';

const VIEWS = ROUTE_VIEWS.dataRequest;

export function DataRequestsPage() {
  const t = useTranslations('onboarding');
  const [view, setView] = useViewParam(VIEWS, 'sent');
  return (
    <Page title={t('requestsPage.title')} description={t('requestsPage.description')}>
      <Tabs
        label={t('requestsPage.title')}
        items={VIEWS.map((v) => ({ value: v, label: t(`requestsPage.view.${v}`) }))}
        value={view}
        onChange={(v) => setView(v)}
      >
        <div className="u-stack">{view === 'received' ? <ReceivedDataRequestsPanel /> : <SentDataRequestsPanel />}</div>
      </Tabs>
    </Page>
  );
}
