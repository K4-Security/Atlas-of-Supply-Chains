'use client';

import { useTranslations } from 'next-intl';

import { ROUTE_VIEWS, ROUTES } from '@/shared/config';
import { useViewParam } from '@/shared/hooks/useViewParam';
import { Page } from '@/layout/Page';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import { Tabs } from '@/shared/ui/Tabs';

import { ConnectedPanel } from './ConnectedPanel';
import { ReceivedRequestsPanel } from './ReceivedRequestsPanel';
import { SentRequestsPanel } from './SentRequestsPanel';

const VIEWS = ROUTE_VIEWS.connectionRequests;

export function ConnectionRequestsPage() {
  const t = useTranslations('connection');
  const [view, setView] = useViewParam(VIEWS, 'connected');
  return (
    <Page
      title={t('requests.title')}
      description={t('requests.description')}
      actions={
        <ButtonLink variant="secondary" href={ROUTES.companySearch}>
          {t('sent.newRequest')}
        </ButtonLink>
      }
    >
      <Tabs
        label={t('requests.title')}
        items={VIEWS.map((v) => ({ value: v, label: t(`requests.view.${v}`) }))}
        value={view}
        onChange={(v) => setView(v)}
      >
        <div className="u-stack">
          {view === 'connected' ? (
            <ConnectedPanel />
          ) : view === 'sent' ? (
            <SentRequestsPanel />
          ) : (
            <ReceivedRequestsPanel />
          )}
        </div>
      </Tabs>
    </Page>
  );
}
