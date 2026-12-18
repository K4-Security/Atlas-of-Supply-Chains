'use client';

import { useTranslations } from 'next-intl';

import { ROUTES } from '@/shared/config';
import { useSentConnectionsPageQuery } from '@/query/connection';
import { useCompanyDetailQuery } from '@/query/company';
import { useFormatDate } from '@/shared/hooks/useFormatDate';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import { Card } from '@/shared/ui/Card';
import { CompanyFilterChip } from '@/component/company/CompanyFilterChip';
import { FocusMissing } from '@/shared/ui/FocusMissing';
import { useListState } from '@/shared/hooks/useListState';
import { useFilters, usePeriodGroup } from '@/shared/ui/FilterPanel';
import { ListSearch } from '@/shared/ui/ListSearch';
import { QueryState } from '@/shared/ui/QueryState';
import { Skeleton } from '@/shared/ui/Skeleton';
import { StateView } from '@/shared/ui/StateView';
import { Table } from '@/shared/ui/Table';
import { Tabs } from '@/shared/ui/Tabs';

import { CONNECTION_TYPE } from '@/constants/connection';
import type { ConnectionRow } from '@/schema/connection';
import { CompanyCell, ReviewButton, SentStatusCell } from '../ConnectionCells';

const STATUS_TABS = ['all', 'CONNECTED', 'REQUESTED', 'REJECTED'] as const;
type StatusTab = (typeof STATUS_TABS)[number];
const FILTER_KEYS = ['type', 'period', 'company'] as const;

export function SentRequestsPanel() {
  const t = useTranslations('connection');
  const formatDate = useFormatDate();
  const list = useListState({ filterKeys: FILTER_KEYS, defaultTab: 'all' });
  const query = useSentConnectionsPageQuery(list.query);
  const data = query.data;
  const status = ((query.isPlaceholderData ? null : data?.tab) ?? list.tab ?? 'all') as StatusTab;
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
    <>
      <Card title={t('sent.tableTitle')}>
        <div className="u-stack">
          <p className="u-small u-muted">{t('requests.hint.sent')}</p>
          <ListSearch label={t('sent.tableTitle')} value={list.q} onSearch={list.setQ} filters={filters} />
          {companyId && (
            <CompanyFilterChip
              name={only.data?.name ?? t('filter.company')}
              onClear={() => list.set({ company: null })}
            />
          )}
          <Tabs
            label={t('sent.tableTitle')}
            items={STATUS_TABS.map((key) => ({
              value: key,
              label: t(`sent.count.${key}`),
              count: data?.counts[key],
            }))}
            value={status}
            onChange={list.setTab}
          >
            <FocusMissing id={list.focusAsked} rows={query.isPlaceholderData ? undefined : data?.items} />
            <QueryState query={query} ns="connection" skeleton={<Skeleton variant="table" columns={4} />}>
              {(data) => (
                <Table<ConnectionRow>
                  caption={t('sent.tableTitle')}
                  rows={data.items}
                  getRowKey={(r) => r.id}
                  highlightKey={list.focus}
                  server={{ total: data.total, page: data.page, pageSize: data.pageSize, onPage: list.setPage }}
                  onClear={list.narrowed ? list.clear : null}
                  empty={
                    data.counts.all ? (
                      <StateView title={t('emptyState.sentTab')} />
                    ) : (
                      <StateView
                        title={t('emptyState.sent')}
                        description={t('emptyState.sentHint')}
                        actions={<ButtonLink href={ROUTES.companySearch}>{t('sent.newRequest')}</ButtonLink>}
                      />
                    )
                  }
                  columns={[
                    {
                      key: 'company',
                      truncate: true,
                      header: t('sent.col.company'),
                      cell: (r) => <CompanyCell company={r.company} />,
                    },
                    { key: 'requestedAt', header: t('sent.col.requestedAt'), cell: (r) => formatDate(r.createdAt) },
                    { key: 'status', header: t('sent.col.status'), cell: (r) => <SentStatusCell row={r} /> },
                    {
                      key: 'action',
                      header: t('sent.col.action'),
                      actions: true,
                      // One button per row: Revise and Resend request are in the details, next to the request and the reply.
                      cell: (r) => <ReviewButton row={r} />,
                    },
                  ]}
                />
              )}
            </QueryState>
          </Tabs>
        </div>
      </Card>
    </>
  );
}
