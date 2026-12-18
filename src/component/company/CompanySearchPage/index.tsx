'use client';

import { useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';

import { useCompanySearchPageQuery } from '@/query/company';
import { useListState } from '@/shared/hooks/useListState';
import { Page } from '@/layout/Page';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { CompanyName } from '@/component/company/CompanyName';
import { FilterPanel, FilterToggle, useFilterPanelId, useFilters } from '@/shared/ui/FilterPanel';
import { QueryState } from '@/shared/ui/QueryState';
import { Skeleton } from '@/shared/ui/Skeleton';
import { StateView } from '@/shared/ui/StateView';
import { Table } from '@/shared/ui/Table';

import type { CompanySearchParams } from '@/api/company';
import {
  SEARCH_FIELDS,
  SEARCH_IDENTIFIER_FILTERS,
  SEARCH_RELATION_FILTERS,
  type SearchField,
} from '@/constants/company';
import type { SearchCompany } from '@/schema/company';
import { CompanyDetailModal } from '../CompanyDetailModal';
import { InviteModal } from '../InviteModal';
import { IdentifierCell, RelationCell } from './CompanyCells';
import { CompanySearchBar } from './CompanySearchBar';
import { guideTarget } from '@/lib/guide/target';
import { companyDetailTarget } from '@/constants/guide';

const FILTER_KEYS = ['view', 'identifier', 'relation', 'supply'] as const;

type CompanySearchPageProps = {
  renderRequestModal: (company: SearchCompany | null, onClose: () => void) => ReactNode;
  renderDisconnect?: (connectionId: string, companyName: string) => ReactNode;
};

/** Searches only after the user supplies a term. Callers supply the connection and disconnect actions. */
export function CompanySearchPage({ renderRequestModal, renderDisconnect }: CompanySearchPageProps) {
  const t = useTranslations('company');
  const [inviting, setInviting] = useState(false);
  const list = useListState({ filterKeys: FILTER_KEYS });
  const partners = list.filters.view?.includes('partners') ?? false;
  const fieldParam = list.get('field') as SearchField | null;
  const field: SearchField = fieldParam && SEARCH_FIELDS.includes(fieldParam) ? fieldParam : 'ALL';
  const applied: CompanySearchParams = { q: list.q, field, identifier: [], relation: [] };

  const [requesting, setRequesting] = useState<SearchCompany | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);

  const [syncedFocus, setSyncedFocus] = useState<string | null>(null);
  if (list.focus && syncedFocus !== list.focus) {
    setSyncedFocus(list.focus);
    setDetailId(list.focus);
  }
  const params = new URLSearchParams(list.query);
  params.delete('view');
  params.set('field', field);
  if (partners) params.set('scope', 'partners');
  const apiQuery = params.toString();
  const searched = Boolean(list.q);
  const query = useCompanySearchPageQuery(apiQuery, searched);

  const panelId = useFilterPanelId();
  const filters = useFilters<SearchCompany>(
    [
      {
        key: 'view',
        label: t('search.filter.scope'),
        options: [{ value: 'partners', label: t('search.view.partners') }],
      },
      {
        key: 'identifier',
        label: t('search.filter.identifier'),
        options: SEARCH_IDENTIFIER_FILTERS.map((k) => ({ value: k, label: t(`identifyStatus.${k}`) })),
      },
      {
        key: 'relation',
        label: t('search.filter.relation'),
        options: SEARCH_RELATION_FILTERS.filter((r) => !partners || r === 'CONNECTED').map((r) => ({
          value: r,
          label: t(`search.relation.${r}`),
        })),
      },
      {
        key: 'supply',
        label: t('search.filter.supply'),
        options: (['SUPPLIER', 'CUSTOMER', 'INVITE'] as const).map((d) => ({
          value: d,
          label: t(`search.filter.supplyOption.${d}`),
        })),
      },
    ],
    {},
    { values: list.filters, set: list.setFilters },
  );
  const otherFilters = Boolean(list.q) || filters.count > (partners ? 1 : 0);
  const canFilter = searched && query.isSuccess && (query.data.total > 0 || filters.count > 0);

  return (
    <Page
      title={t('search.title')}
      description={t('search.description')}
      actions={<Button onClick={() => setInviting(true)}>{t('search.invite')}</Button>}
    >
      <Card>
        <div className="u-stack">
          <CompanySearchBar
            key={`${list.q}|${field}`}
            applied={applied}
            onChange={(next) =>
              list.set({
                q: next.q || null,
                field: next.field === 'ALL' ? null : next.field,
                ...(next.q ? {} : Object.fromEntries(FILTER_KEYS.map((key) => [key, null]))),
              })
            }
            filter={<FilterToggle filters={filters} panelId={panelId} showLabel disabled={!canFilter} />}
          />
          {canFilter && <FilterPanel filters={filters} id={panelId} />}
        </div>
      </Card>
      <Card title={t(partners ? 'search.view.partners' : 'search.resultTitle')}>
        {!searched ? (
          <StateView title={t('search.prompt')} description={t('search.promptHint')} />
        ) : (
          <QueryState query={query} ns="company" skeleton={<Skeleton variant="table" columns={4} />}>
            {(data) => (
              <div {...guideTarget(data.items.length > 0 && 'company-results')}>
                <Table<SearchCompany>
                  caption={t(partners ? 'search.view.partners' : 'search.resultTitle')}
                  rows={data.items}
                  getRowKey={(r) => r.id}
                  highlightKey={list.focus}
                  server={{ total: data.total, page: data.page, pageSize: data.pageSize, onPage: list.setPage }}
                  countLabel={(count) => t('search.count', { count })}
                  onClear={otherFilters ? list.clear : null}
                  empty={
                    partners ? (
                      <StateView
                        title={t('search.emptyPartners')}
                        description={t('search.emptyPartnersHint')}
                        actions={
                          <Button variant="secondary" onClick={list.clear}>
                            {t('search.showAll')}
                          </Button>
                        }
                      />
                    ) : (
                      <StateView
                        title={t('search.empty')}
                        description={t('search.emptyHint')}
                        actions={
                          <Button variant="secondary" onClick={() => setInviting(true)}>
                            {t('search.invite')}
                          </Button>
                        }
                      />
                    )
                  }
                  columns={[
                    {
                      key: 'company',
                      truncate: true,
                      header: t('search.col.company'),
                      cell: (r) => (
                        <CompanyName name={r.name} identifierStatus={r.identifierStatus} validity={r.validity} />
                      ),
                    },
                    { key: 'identifier', header: t('search.col.identifier'), cell: (r) => <IdentifierCell row={r} /> },
                    { key: 'relation', header: t('search.col.relation'), cell: (r) => <RelationCell row={r} /> },
                    {
                      key: 'detail',
                      header: t('search.col.detail'),
                      actions: true,
                      cell: (r) => (
                        <Button
                          size="small"
                          variant="secondary"
                          aria-label={t('search.viewDetailOf', { name: r.name })}
                          onClick={() => setDetailId(r.id)}
                          {...guideTarget(companyDetailTarget(r.id))}
                        >
                          {t('search.viewDetail')}
                        </Button>
                      ),
                    },
                  ]}
                />
              </div>
            )}
          </QueryState>
        )}
      </Card>
      <CompanyDetailModal
        companyId={detailId}
        onClose={() => setDetailId(null)}
        onRequest={(c) => setRequesting(c)}
        renderDisconnect={renderDisconnect}
      />
      {renderRequestModal(requesting, () => setRequesting(null))}
      <InviteModal open={inviting} onClose={() => setInviting(false)} />
    </Page>
  );
}
