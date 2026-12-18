'use client';

import { useTranslations } from 'next-intl';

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
import { IdentifierCell, RelationCell } from '@/component/company/CompanySearchPage/CompanyCells';
import { useRequestReason } from '@/hooks/company';
import { useCompanyDetailStore } from '@/store/companyStore';
import { useDataRequestModalStore } from '@/store/onboardingStore';

import { SEARCH_IDENTIFIER_FILTERS } from '@/constants/company';
import type { SearchCompany } from '@/schema/company';
import { guideTarget } from '@/lib/guide/target';
import { useRouter } from '@/i18n/navigation';

// The same verification and supply filters as Find Companies; the partner scope already fixes the connection status.
const FILTER_KEYS = ['identifier', 'supply'] as const;

/** Companies connected with yours. Uses the company search API with scope=partners, the list Find Companies used for its partner view. */
export function ConnectedPanel() {
  const t = useTranslations('connection');
  const tCompany = useTranslations('company');
  const tOnboarding = useTranslations('onboarding');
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
        label: tCompany('search.filter.identifier'),
        options: SEARCH_IDENTIFIER_FILTERS.map((k) => ({ value: k, label: tCompany(`identifyStatus.${k}`) })),
      },
      {
        key: 'supply',
        label: tCompany('search.filter.supply'),
        options: (['SUPPLIER', 'CUSTOMER', 'INVITE'] as const).map((d) => ({
          value: d,
          label: tCompany(`search.filter.supplyOption.${d}`),
        })),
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
                  header: tCompany('search.col.company'),
                  cell: (r) => (
                    <CompanyName name={r.name} identifierStatus={r.identifierStatus} validity={r.validity} />
                  ),
                },
                {
                  key: 'identifier',
                  header: tCompany('search.col.identifier'),
                  cell: (r) => <IdentifierCell row={r} />,
                },
                {
                  key: 'relation',
                  header: tCompany('search.col.relation'),
                  cell: (r) => <RelationCell row={r} />,
                  priority: 'low',
                },
                {
                  key: 'action',
                  header: t('sent.col.action'),
                  actions: true,
                  cell: (r) => (
                    <span className="u-inline">
                      <Button
                        size="small"
                        disabledReason={requestReason(r)}
                        {...guideTarget('request-data')}
                        aria-label={`${r.name} ${tOnboarding('verification.newRequest')}`}
                        onClick={() => openRequest({ partnerId: r.id, onSent: showSent })}
                      >
                        {tOnboarding('verification.newRequest')}
                      </Button>
                      <Button
                        size="small"
                        variant="secondary"
                        aria-label={tCompany('search.viewDetailOf', { name: r.name })}
                        onClick={() => showDetail(r.id, { dataRequest: false })}
                      >
                        {tCompany('search.viewDetail')}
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
