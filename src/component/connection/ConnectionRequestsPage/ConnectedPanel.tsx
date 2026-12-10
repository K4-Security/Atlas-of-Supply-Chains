'use client';

import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';

import { ROUTES } from '@/shared/config';
import { linkTargetPath } from '@/shared/config/linkTarget';
import { useCompanySearchPageQuery } from '@/query/company';
import { useListState } from '@/shared/hooks/useListState';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import { Card } from '@/shared/ui/Card';
import { useFilters } from '@/shared/ui/FilterPanel';
import { ListSearch } from '@/shared/ui/ListSearch';
import { QueryState } from '@/shared/ui/QueryState';
import { Skeleton } from '@/shared/ui/Skeleton';
import { StateView } from '@/shared/ui/StateView';
import { Table } from '@/shared/ui/Table';
import { CompanyName } from '@/component/company/CompanyName';
import { IdentifierCell, RelationCell, useRequestReason } from '@/component/company/CompanySearchPage/CompanyCells';
import { useCompanyDetailStore } from '@/store/companyStore';
import { useDataRequestModalStore } from '@/store/onboardingStore';

import { SEARCH_IDENTIFIER_FILTERS } from '@/constants/company';
import type { SearchCompany } from '@/schema/company';

// The same verification and supply filters as Find Companies; the partner scope already fixes the connection status.
const FILTER_KEYS = ['identifier', 'supply'] as const;

/** Companies connected with yours. Uses the company search API with scope=partners, the list Find Companies used for its partner view. */
export function ConnectedPanel() {
  const { t } = useTranslation(['connection', 'company', 'onboarding', 'common']);
  const list = useListState({ filterKeys: FILTER_KEYS });
  const query = useCompanySearchPageQuery(`${list.query}&field=ALL&scope=partners`);
  const showDetail = useCompanyDetailStore((s) => s.show);
  const openRequest = useDataRequestModalStore((s) => s.show);
  // The same verification gate as Request data in the company details and on the supply chain map.
  const requestReason = useRequestReason();
  const filters = useFilters<SearchCompany>(
    [
      {
        key: 'identifier',
        label: t('search.filter.identifier', { ns: 'company' }),
        options: SEARCH_IDENTIFIER_FILTERS.map((k) => ({ value: k, label: t(`identifyStatus.${k}`, { ns: 'company' }) })),
      },
      {
        key: 'supply',
        label: t('search.filter.supply', { ns: 'company' }),
        options: (['SUPPLIER', 'CUSTOMER', 'INVITE'] as const).map((d) => ({ value: d, label: t(`search.filter.supplyOption.${d}`, { ns: 'company' }) })),
      },
    ],
    {},
    { values: list.filters, set: list.setFilters },
  );
  const router = useRouter();
  const showSent = (id: string) => router.push(linkTargetPath({ type: 'SENT_DATA', id }));

  return (
    <Card title={t('connected.tableTitle')}>
      <div className="u-stack">
        <p className="u-small u-muted">{t('requests.hint.connected')}</p>
        <ListSearch label={t('connected.tableTitle')} value={list.q} onSearch={list.setQ} filters={filters} />
        <QueryState query={query} ns="company" skeleton={<Skeleton variant="table" columns={4} />}>
          {(data) => (
            <Table<SearchCompany>
              caption={t('connected.tableTitle')}
              rows={data.items}
              getRowKey={(r) => r.id}
              highlightKey={list.focus}
              server={{ total: data.total, page: data.page, pageSize: data.pageSize, onPage: list.setPage }}
              onClear={list.narrowed ? list.clear : null}
              empty={
                list.narrowed ? (
                  <StateView title={t('connected.emptySearch')} />
                ) : (
                  <StateView
                    title={t('connected.empty')}
                    description={t('connected.emptyHint')}
                    actions={<ButtonLink href={ROUTES.companySearch}>{t('sent.newRequest')}</ButtonLink>}
                  />
                )
              }
              columns={[
                {
                  key: 'company',
                  truncate: true,
                  header: t('search.col.company', { ns: 'company' }),
                  cell: (r) => <CompanyName name={r.name} identifierStatus={r.identifierStatus} validity={r.validity} />,
                },
                { key: 'identifier', header: t('search.col.identifier', { ns: 'company' }), cell: (r) => <IdentifierCell row={r} /> },
                { key: 'relation', header: t('search.col.relation', { ns: 'company' }), cell: (r) => <RelationCell row={r} />, priority: 'low' },
                {
                  key: 'action',
                  header: t('sent.col.action'),
                  actions: true,
                  cell: (r) => (
                    <span className="u-inline">
                      <Button
                        size="small"
                        disabledReason={requestReason(r)}
                        aria-label={`${r.name} ${t('verification.newRequest', { ns: 'onboarding' })}`}
                        onClick={() => openRequest({ partnerId: r.id, onSent: showSent })}
                      >
                        {t('verification.newRequest', { ns: 'onboarding' })}
                      </Button>
                      <Button size="small" variant="secondary" aria-label={t('search.viewDetailOf', { ns: 'company', name: r.name })} onClick={() => showDetail(r.id, { dataRequest: false })}>
                        {t('search.viewDetail', { ns: 'company' })}
                      </Button>
                    </span>
                  ),
                },
              ]}
            />
          )}
        </QueryState>
      </div>
    </Card>
  );
}
