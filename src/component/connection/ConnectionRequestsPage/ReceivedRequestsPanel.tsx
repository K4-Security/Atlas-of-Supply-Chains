'use client';

import { useTranslations } from 'next-intl';

import { useReceivedConnectionsPageQuery } from '@/query/connection';
import { useCompanyDetailQuery } from '@/query/company';
import { useFormatDate } from '@/shared/hooks/useFormatDate';
import { useListState } from '@/shared/hooks/useListState';
import { Card } from '@/shared/ui/Card';
import { CompanyFilterChip } from '@/component/company/CompanyFilterChip';
import { FocusMissing } from '@/shared/ui/FocusMissing';
import { useFilters, usePeriodGroup } from '@/shared/ui/FilterPanel';
import { ListSearch } from '@/shared/ui/ListSearch';
import { QueryState } from '@/shared/ui/QueryState';
import { Skeleton } from '@/shared/ui/Skeleton';
import { StateView } from '@/shared/ui/StateView';
import { Table } from '@/shared/ui/Table';
import { Tabs } from '@/shared/ui/Tabs';

import { CONNECTION_TYPE } from '@/constants/connection';
import type { ConnectionRow } from '@/schema/connection';
import { CompanyCell, ContentCell, ReviewButton, StatusCell } from '../ConnectionCells';

const TABS = ['done', 'pending'] as const;
type Tab = (typeof TABS)[number];
const FILTER_KEYS = ['type', 'period', 'company'] as const;

export function ReceivedRequestsPanel() {
  const t = useTranslations('connection');
  const formatDate = useFormatDate();
  const list = useListState({ filterKeys: FILTER_KEYS, defaultTab: 'done' });
  const query = useReceivedConnectionsPageQuery(list.query);
  const data = query.data;
  const tab = ((query.isPlaceholderData ? null : data?.tab) ?? list.tab ?? 'done') as Tab;
  const companyId = list.filters.company[0] ?? null;
  const only = useCompanyDetailQuery(companyId);
  const periodGroup = usePeriodGroup(t('filter.requestedAt'));
  const filters = useFilters<ConnectionRow>(
    [
      {
        key: 'type',
        label: t('detail.type'),
        options: CONNECTION_TYPE.map((v) => ({ value: v, label: t(`type.${v}`) })),
      },
      periodGroup,
    ],
    {},
    { values: list.filters, set: list.setFilters },
  );

  return (
    <Card title={t('received.tableTitle')}>
      <div className="u-stack">
        <p className="u-small u-muted">{t('requests.hint.received')}</p>
        <ListSearch label={t('received.tableTitle')} value={list.q} onSearch={list.setQ} filters={filters} />
        {companyId && (
          <CompanyFilterChip
            name={only.data?.name ?? t('filter.company')}
            onClear={() => list.set({ company: null })}
          />
        )}
        <Tabs
          label={t('received.tableTitle')}
          items={TABS.map((key) => ({ value: key, label: t(`received.tab.${key}`), count: data?.counts[key] }))}
          value={tab}
          onChange={list.setTab}
        >
          <FocusMissing id={list.focusAsked} rows={query.isPlaceholderData ? undefined : data?.items} />
          <QueryState query={query} ns="connection" skeleton={<Skeleton variant="table" columns={5} />}>
            {(data) => (
              <Table<ConnectionRow>
                caption={t('received.tableTitle')}
                rows={data.items}
                getRowKey={(r) => r.id}
                highlightKey={list.focus}
                server={{ total: data.total, page: data.page, pageSize: data.pageSize, onPage: list.setPage }}
                onClear={list.narrowed ? list.clear : null}
                empty={
                  tab === 'done' ? (
                    <StateView title={t('emptyState.done')} description={t('emptyState.doneHint')} />
                  ) : (
                    <StateView
                      title={t(data.counts.done ? 'received.emptyPending' : 'emptyState.received')}
                      description={t('emptyState.receivedHint')}
                    />
                  )
                }
                columns={[
                  {
                    key: 'company',
                    truncate: true,
                    header: t('received.col.company'),
                    cell: (r) => <CompanyCell company={r.company} />,
                  },
                  {
                    key: 'content',
                    header: t('received.col.content'),
                    cell: (r) => <ContentCell row={r} />,
                    priority: 'low',
                  },
                  { key: 'requestedAt', header: t('received.col.requestedAt'), cell: (r) => formatDate(r.createdAt) },
                  {
                    key: 'status',
                    header: t('received.col.status'),
                    cell: (r) => <StatusCell row={r} />,
                  },
                  {
                    key: 'decision',
                    header: t('received.col.decision'),
                    actions: true,
                    cell: (r) => <ReviewButton row={r} />,
                  },
                ]}
              />
            )}
          </QueryState>
        </Tabs>
      </div>
    </Card>
  );
}
