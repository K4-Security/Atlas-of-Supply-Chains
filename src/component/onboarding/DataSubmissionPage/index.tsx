'use client';

import { ScrollFade } from '@/shared/ui/ScrollFade';
import { useState } from 'react';
import { useTranslations } from 'next-intl';

import { useDemoMessage } from '@/hooks/demoMessage';
import { useIdentityValid, useIdentifierVerified } from '@/hooks/identifier';
import { DATA_FILTER_KEYS, useDataRequestFilters, usePartnerReason, useRequestSelection } from '@/hooks/onboarding';
import { useDataRequestsPageQuery, useFinalSubmitMutation } from '@/query/onboarding';
import { useCompanyDetailQuery } from '@/query/company';
import { useFormatDate } from '@/shared/hooks/useFormatDate';
import { useListState } from '@/shared/hooks/useListState';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { CompanyFilterChip } from '@/component/company/CompanyFilterChip';
import { blocksSubmit } from '@/shared/lib/errorCause';
import { ErrorAlert } from '@/shared/ui/ErrorAlert';
import { FocusMissing } from '@/shared/ui/FocusMissing';
import { ListSearch } from '@/shared/ui/ListSearch';
import { ConfirmModal } from '@/shared/ui/Modal/ConfirmModal';
import { QueryState } from '@/shared/ui/QueryState';
import { Skeleton } from '@/shared/ui/Skeleton';
import { StateView } from '@/shared/ui/StateView';
import { StatusChip } from '@/shared/ui/StatusChip';
import { Table } from '@/shared/ui/Table';
import { Tabs } from '@/shared/ui/Tabs';
import { useToastStore } from '@/shared/ui/Toast';

import { isBeforeDeadline, submitBlocker } from '@/constants/onboarding';
import type { DataItem, DataRequest } from '@/schema/onboarding';
import { DueCell, ExtensionNote, SupplierExtension } from '../Extension';
import { ReturnedNote } from '../ReturnedNote';
import {
  DataItemLabel,
  DetailToggle,
  DataStageChip,
  DataStageSteps,
  DataStatusCell,
  DataValueCell,
  ItemNameCell,
  ItemsSummary,
  RequestCompanyCell,
} from '../DataCells';
import { SubmitGuide } from './SubmitGuide';
import { SubmitItemModal } from './SubmitItemModal';

const TABS = ['open', 'closed'] as const;
type Tab = (typeof TABS)[number];

export function ReceivedDataRequestsPanel() {
  const t = useTranslations('onboarding');
  const demoMessage = useDemoMessage();
  const tCommon = useTranslations('common');
  const formatDate = useFormatDate();
  const identityValid = useIdentityValid();
  const identifierVerified = useIdentifierVerified();
  const list = useListState({ filterKeys: DATA_FILTER_KEYS, defaultTab: 'open' });
  const query = useDataRequestsPageQuery('received', list.query);
  const data = query.data;
  const companyId = list.filters.company[0] ?? null;
  const only = useCompanyDetailQuery(companyId);
  const filters = useDataRequestFilters({ values: list.filters, set: list.setFilters });
  const tab = ((query.isPlaceholderData ? null : data?.tab) ?? list.tab ?? 'open') as Tab;
  const { focus, selectedId, selected, itemsRef, one, clearSelected, toggle } = useRequestSelection(list);
  const [editing, setEditing] = useState<DataItem | null>(null);
  const [confirming, setConfirming] = useState(false);
  const finalSubmit = useFinalSubmitMutation();
  const showToast = useToastStore((s) => s.show);
  const partnerReason = usePartnerReason(selected?.company);
  const expiredReason = !identifierVerified
    ? t('common.ownVerificationRequired')
    : !identityValid
      ? t('common.ourExpired')
      : partnerReason;
  const blocker = selected ? submitBlocker(selected) : null;
  const pastDue = selected && !isBeforeDeadline(selected.dueDate);
  const finalSubmitReason =
    expiredReason ?? (blocker ? t(`submission.blocked.${blocker}`) : pastDue ? t('error.SUBMIT_PAST_DUE') : null);
  const locked = !selected || selected.status !== 'OPEN' || Boolean(selected.submittedAt);
  const closeConfirm = () => {
    setConfirming(false);
    finalSubmit.reset();
  };

  return (
    <>
      <Card title={t('submission.requestsTitle')}>
        <div className="u-stack">
          <p className="u-small u-muted">{t('requestsPage.hint.received')}</p>
          <ListSearch label={t('submission.requestsTitle')} value={list.q} onSearch={list.setQ} filters={filters} />
          {companyId && (
            <CompanyFilterChip
              name={only.data?.name ?? t('filter.company')}
              onClear={() => list.set({ company: null })}
            />
          )}
          <Tabs
            label={t('submission.requestsTitle')}
            items={TABS.map((key) => ({ value: key, label: t(`common.tab.${key}`), count: data?.counts[key] }))}
            value={tab}
            onChange={list.setTab}
          >
            <FocusMissing id={list.focusAsked} rows={query.isPlaceholderData ? undefined : data?.items} />
            <QueryState query={query} ns="onboarding" skeleton={<Skeleton variant="table" columns={6} />}>
              {(data) => (
                <Table<DataRequest>
                  caption={t('submission.requestsTitle')}
                  rows={data.items}
                  getRowKey={(r) => r.id}
                  highlightKey={focus.id}
                  selectedKey={selectedId}
                  server={{ total: data.total, page: data.page, pageSize: data.pageSize, onPage: list.setPage }}
                  onClear={list.narrowed ? list.clear : null}
                  empty={
                    tab === 'closed' ? (
                      <StateView title={t('common.emptyClosed')} />
                    ) : (
                      <StateView title={t('common.empty')} description={t('common.emptyHint')} />
                    )
                  }
                  columns={[
                    {
                      key: 'company',
                      truncate: true,
                      header: t('submission.requestCol.company'),
                      cell: (r) => <RequestCompanyCell request={r} />,
                    },
                    { key: 'items', header: t('common.itemsSummary'), cell: (r) => <ItemsSummary request={r} /> },
                    {
                      key: 'requestedAt',
                      header: t('submission.requestCol.requestedAt'),
                      cell: (r) => formatDate(r.createdAt),
                    },
                    { key: 'due', header: t('submission.requestCol.due'), cell: (r) => <DueCell request={r} /> },
                    { key: 'stage', header: t('common.stage'), cell: (r) => <DataStageChip request={r} /> },
                    {
                      key: 'view',
                      header: t('common.detailCol'),
                      actions: true,
                      cell: (r) => (
                        <DetailToggle
                          company={r.company.name}
                          open={r.id === selectedId}
                          onClick={() => toggle(r.id)}
                        />
                      ),
                    },
                  ]}
                />
              )}
            </QueryState>
          </Tabs>
        </div>
      </Card>

      <div ref={itemsRef} className="u-scroll-margin">
        <Card
          title={selected ? `${t('submission.itemsTitle')} · ${selected.company.name}` : t('submission.itemsTitle')}
          actions={
            selected?.status === 'OPEN' &&
            (selected.submittedAt ? (
              <StatusChip tone="info">{t('stage.SUBMITTED')}</StatusChip>
            ) : (
              <>
                <SupplierExtension key={selected.id} request={selected} />
                <Button disabledReason={finalSubmitReason} onClick={() => setConfirming(true)}>
                  {t('submission.finalSubmit')}
                </Button>
              </>
            ))
          }
        >
          {!selectedId ? (
            <p className="u-empty">{t('common.selectRequest')}</p>
          ) : (
            <QueryState
              query={one}
              ns="onboarding"
              errorActions={
                <Button variant="secondary" onClick={clearSelected}>
                  {tCommon('action.viewList')}
                </Button>
              }
            >
              {(selected) => (
                <div className="u-stack">
                  <DataStageSteps request={selected} />
                  {selected.message && <p className="u-small u-muted">{demoMessage(selected.message)}</p>}
                  <ReturnedNote request={selected} />
                  <ExtensionNote request={selected} />
                  {selected.status === 'OPEN' && !selected.submittedAt && (
                    <SubmitGuide
                      request={selected}
                      blocked={expiredReason ?? (pastDue ? t('error.SUBMIT_PAST_DUE') : null)}
                    />
                  )}
                  {selected.status === 'OPEN' && (
                    <p className={selected.submittedAt ? 'u-notice u-small' : 'u-small u-muted'}>
                      {selected.submittedAt
                        ? t('submission.submittedNote', { date: formatDate(selected.submittedAt, true) })
                        : t('submission.draftNote')}
                    </p>
                  )}
                  <Table<DataItem>
                    caption={t('submission.itemsTitle')}
                    rows={selected.items}
                    numbered
                    getRowKey={(i) => i.id}
                    highlightKey={selected.id === focus.id ? focus.item : null}
                    columns={[
                      { key: 'item', header: t('submission.itemCol.item'), cell: (i) => <ItemNameCell item={i} /> },
                      { key: 'value', header: t('submission.itemCol.value'), cell: (i) => <DataValueCell item={i} /> },
                      {
                        key: 'verification',
                        header: t('submission.itemCol.verification'),
                        cell: (i) => <DataStatusCell item={i} />,
                      },
                      {
                        key: 'action',
                        header: t('submission.itemCol.action'),
                        actions: true,
                        cell: (i) =>
                          !locked ? (
                            <Button
                              size="small"
                              variant={i.status === 'MISSING' || i.status === 'MISMATCH' ? 'primary' : 'tertiary'}
                              disabledReason={i.status === 'VERIFYING' ? t('submission.verifyingHint') : expiredReason}
                              onClick={() => setEditing(i)}
                            >
                              {t(
                                i.status === 'MISMATCH'
                                  ? 'submission.resubmit'
                                  : i.status === 'MISSING'
                                    ? 'submission.submit'
                                    : 'submission.edit',
                              )}
                            </Button>
                          ) : null,
                      },
                    ]}
                  />
                </div>
              )}
            </QueryState>
          )}
        </Card>
      </div>
      {selected && <SubmitItemModal requestId={selected.id} item={editing} onClose={() => setEditing(null)} />}
      {selected && (
        <ConfirmModal
          open={confirming}
          onClose={closeConfirm}
          onConfirm={() =>
            finalSubmit.mutate(selected.id, {
              onSuccess: () => {
                showToast(t('submission.finalSubmitted', { company: selected.company.name }));
                closeConfirm();
              },
            })
          }
          tone="primary"
          title={t('submission.confirmTitle', { company: selected.company.name })}
          confirmLabel={t('submission.finalSubmit')}
          cancelLabel={tCommon('action.cancel')}
          busy={finalSubmit.isPending}
          busyLabel={tCommon('state.submitting')}
          confirmDisabled={Boolean(finalSubmitReason) || blocksSubmit(finalSubmit.error)}
        >
          <div className="u-stack-sm u-text">
            <p>{t('submission.confirmBody')}</p>
            <ScrollFade>
              <ul className="u-review-list" aria-label={t('submission.confirmListLabel')}>
                {selected.items.map((i) => (
                  <li key={i.id}>
                    <span className="u-stack-xs">
                      <strong>
                        <DataItemLabel item={i} />
                      </strong>
                    </span>
                    <span className="u-stack-xs u-min0">
                      {i.value ? (
                        <span className="u-break">{i.value}</span>
                      ) : (
                        <span className="u-muted">{t('value.none')}</span>
                      )}
                      <DataStatusCell item={i} />
                    </span>
                  </li>
                ))}
              </ul>
            </ScrollFade>
            <ErrorAlert error={finalSubmit.error} ns="onboarding" />
          </div>
        </ConfirmModal>
      )}
    </>
  );
}
