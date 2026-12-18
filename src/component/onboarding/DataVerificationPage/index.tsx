'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';

import { ROUTES } from '@/shared/config';
import { linkTargetPath } from '@/shared/config/linkTarget';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import { useIdentityValid, useIdentifierVerified } from '@/hooks/identifier';
import { DATA_FILTER_KEYS, useDataRequestFilters, usePartnerReason, useRequestSelection } from '@/hooks/onboarding';
import { useApproveDataRequestMutation, useDataRequestsPageQuery } from '@/query/onboarding';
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
import { useDataRequestModalStore } from '@/store/onboardingStore';
import { useToastStore } from '@/shared/ui/Toast';

import { requestStage } from '@/constants/onboarding';
import type { DataRequest } from '@/schema/onboarding';
import { CancelRequestModal, EditRequestModal, ReturnRequestModal } from './RequestActions';
import { DueCell } from '../Extension';
import { DataStageChip, DetailToggle, ItemsSummary, RequestCompanyCell } from '../DataCells';
import { RequestItems } from './RequestItems';
import { useRouter } from '@/i18n/navigation';

const TABS = ['open', 'closed'] as const;
type Tab = (typeof TABS)[number];

/** The Sent tab of Connect data. New requests start from the Connected tab of Connect with companies. */
export function SentDataRequestsPanel() {
  const t = useTranslations('onboarding');
  const tCommon = useTranslations('common');
  const formatDate = useFormatDate();
  const list = useListState({ filterKeys: DATA_FILTER_KEYS, defaultTab: 'open' });
  const query = useDataRequestsPageQuery('sent', list.query);
  const data = query.data;
  const approve = useApproveDataRequestMutation();
  const identifierVerified = useIdentifierVerified();
  const identityValid = useIdentityValid();
  const router = useRouter();
  const showToast = useToastStore((s) => s.show);
  const openRequest = useDataRequestModalStore((s) => s.show);
  const companyId = list.filters.company[0] ?? null;
  const only = useCompanyDetailQuery(companyId);
  const filters = useDataRequestFilters({ values: list.filters, set: list.setFilters });
  const tab = ((query.isPlaceholderData ? null : data?.tab) ?? list.tab ?? 'open') as Tab;
  const { focus, selectedId, selected, itemsRef, one, clearSelected, toggle } = useRequestSelection(list);
  const [confirming, setConfirming] = useState(false);
  const [action, setAction] = useState<'edit' | 'cancel' | 'return' | null>(null);
  const partnerReason = usePartnerReason(selected?.company);
  const stage = selected ? requestStage(selected) : null;

  const showSent = (id: string) => router.replace(linkTargetPath({ type: 'SENT_DATA', id }), { scroll: false });
  const newRequest = (options: { partnerId?: string | null; fromId?: string | null } = {}) =>
    openRequest({ ...options, onSent: showSent });

  const isNew = list.get('new') === '1';
  const partnerParam = list.get('partner');
  const fromParam = list.get('from');
  const clearNew = list.set;
  useEffect(() => {
    if (!isNew) return;
    openRequest({
      partnerId: partnerParam,
      fromId: fromParam,
      onSent: showSent,
      onClose: () => clearNew({ new: null, partner: null, from: null }),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNew]);

  const closeConfirm = () => {
    setConfirming(false);
    approve.reset();
  };
  const doApprove = () => {
    if (!selected) return;
    approve.mutate(selected.id, {
      onSuccess: () => {
        closeConfirm();
        showToast(t('verification.approved', { company: selected.company.name }));
      },
    });
  };

  return (
    <>
      <Card title={t('verification.partnersTitle')}>
        <div className="u-stack">
          <p className="u-small u-muted">{t('requestsPage.hint.sent')}</p>
          <ListSearch label={t('verification.partnersTitle')} value={list.q} onSearch={list.setQ} filters={filters} />
          {companyId && (
            <CompanyFilterChip
              name={only.data?.name ?? t('filter.company')}
              onClear={() => list.set({ company: null })}
            />
          )}
          <Tabs
            label={t('verification.partnersTitle')}
            items={TABS.map((key) => ({ value: key, label: t(`common.tab.${key}`), count: data?.counts[key] }))}
            value={tab}
            onChange={list.setTab}
          >
            <FocusMissing id={list.focusAsked} rows={query.isPlaceholderData ? undefined : data?.items} />
            <QueryState query={query} ns="onboarding" skeleton={<Skeleton variant="table" columns={6} />}>
              {(data) => (
                <Table<DataRequest>
                  caption={t('verification.partnersTitle')}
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
                      <StateView
                        title={t('common.emptySent')}
                        description={t('common.emptySentHint')}
                        actions={<ButtonLink href={ROUTES.dataRequestNew}>{t('request.title')}</ButtonLink>}
                      />
                    )
                  }
                  columns={[
                    {
                      key: 'company',
                      truncate: true,
                      header: t('submission.requestCol.company'),
                      cell: (r) => <RequestCompanyCell request={r} />,
                    },
                    { key: 'items', header: t('common.itemsSummary'), cell: (r) => <ItemsSummary request={r} sent /> },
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
          title={
            selected ? t('verification.itemsTitleOf', { company: selected.company.name }) : t('verification.itemsTitle')
          }
          actions={
            selected &&
            (selected.status === 'APPROVED' ? (
              <StatusChip tone="success">{t('common.approved')}</StatusChip>
            ) : selected.status === 'CANCELLED' ? (
              <Button
                variant="secondary"
                disabledReason={
                  selected.company.withdrawn
                    ? t('common.withdrawn')
                    : !identifierVerified
                      ? t('common.ownVerificationRequired')
                      : !identityValid
                        ? t('common.ourExpired')
                        : selected.supplyStatus !== 'CONNECTED'
                          ? t('again.notConnected')
                          : partnerReason
                }
                onClick={() => newRequest({ fromId: selected.id })}
              >
                {t('again.action')}
              </Button>
            ) : (
              <>
                {stage === 'SUBMITTED' ? (
                  <Button
                    variant="tertiary"
                    className="u-danger"
                    disabledReason={identifierVerified ? null : t('common.ownVerificationRequired')}
                    onClick={() => setAction('return')}
                  >
                    {t('returned.action')}
                  </Button>
                ) : (
                  <Button variant="tertiary" className="u-danger" onClick={() => setAction('cancel')}>
                    {t('cancelRequest.action')}
                  </Button>
                )}
                <Button
                  variant="secondary"
                  disabledReason={
                    stage === 'SUBMITTED'
                      ? t('error.EDIT_SUBMITTED')
                      : !identifierVerified
                        ? t('common.ownVerificationRequired')
                        : !identityValid
                          ? t('common.ourExpired')
                          : partnerReason
                  }
                  onClick={() => setAction('edit')}
                >
                  {t('editRequest.action')}
                </Button>
                <Button
                  disabledReason={
                    stage !== 'SUBMITTED'
                      ? t('common.approveHint')
                      : !identifierVerified
                        ? t('common.ownVerificationRequired')
                        : null
                  }
                  onClick={() => setConfirming(true)}
                >
                  {t('verification.approve')}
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
                <RequestItems request={selected} highlightKey={selected.id === focus.id ? focus.item : null} />
              )}
            </QueryState>
          )}
        </Card>
      </div>

      {selected && (
        <ConfirmModal
          open={confirming}
          onClose={closeConfirm}
          onConfirm={doApprove}
          tone="primary"
          title={t('verification.confirmTitle', { company: selected.company.name })}
          confirmLabel={t('verification.approve')}
          cancelLabel={t('verification.cancel')}
          busy={approve.isPending}
          busyLabel={tCommon('state.submitting')}
          confirmDisabled={blocksSubmit(approve.error)}
        >
          {t('verification.confirmBody')}
          <ErrorAlert error={approve.error} ns="onboarding" />
        </ConfirmModal>
      )}
      {selected && action === 'edit' && <EditRequestModal request={selected} onClose={() => setAction(null)} />}
      {selected && action === 'cancel' && <CancelRequestModal request={selected} onClose={() => setAction(null)} />}
      {selected && action === 'return' && <ReturnRequestModal request={selected} onClose={() => setAction(null)} />}
    </>
  );
}
