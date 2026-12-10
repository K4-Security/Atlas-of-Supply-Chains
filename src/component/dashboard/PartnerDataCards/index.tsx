'use client';

import type { UseQueryResult } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useIdentifierVerified } from '@/component/identifier/IdentifierBanner';
import { ROUTES } from '@/shared/config';
import { linkTargetPath } from '@/shared/config/linkTarget';
import { requestStage } from '@/constants/onboarding';
import { DataItemName } from '@/component/onboarding/DataCells';
import { ReturnRequestModal } from '@/component/onboarding/DataVerificationPage/RequestActions';
import { type DataRequest } from '@/schema/onboarding';
import type { Page } from '@/shared/api/list';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import { useApproveDataRequestMutation } from '@/query/onboarding';
import { blocksSubmit, isGone } from '@/shared/lib/errorCause';
import { CompanyName } from '@/component/company/CompanyName';
import { supplyStatusPresentation } from '@/lib/connection/tones';
import { StatusChip } from '@/shared/ui/StatusChip';
import { Button } from '@/shared/ui/Button';
import { ErrorAlert } from '@/shared/ui/ErrorAlert';
import { ConfirmModal } from '@/shared/ui/Modal/ConfirmModal';
import { QueryState } from '@/shared/ui/QueryState';
import { Skeleton } from '@/shared/ui/Skeleton';
import { ResponsiveGrid } from '@/shared/ui/ResponsiveGrid';
import { StateView } from '@/shared/ui/StateView';

import styles from './PartnerDataCards.module.css';

export const CARD_LIMIT = 6;
const ITEM_LIMIT = 2;

export type PartnerTab = 'requestedByMe' | 'requestedFromMe';

type PartnerDataCardsProps = {
  tab: PartnerTab;
  query: UseQueryResult<Page<DataRequest>>;
};


export function PartnerDataCards({ tab, query }: PartnerDataCardsProps) {
  const { t } = useTranslation(['dashboard', 'onboarding', 'common']);
  const identifierVerified = useIdentifierVerified();
  const approve = useApproveDataRequestMutation();
  const [approving, setApproving] = useState<DataRequest | null>(null);
  const [returning, setReturning] = useState<DataRequest | null>(null);
  const sentTab = tab === 'requestedByMe';

  if (!query.data || isGone(query.error)) return <QueryState query={query} ns="onboarding" skeleton={<Skeleton variant="block" height={180} />}>{() => null}</QueryState>;
  const openRequests = query.data.items.filter((req) => req.status === 'OPEN');
  if (openRequests.length === 0) {
    return (
      <StateView
        title={t(sentTab ? 'partnerData.emptySent' : 'partnerData.emptyReceived')}
        description={t(`progress.hintEmpty.${sentTab ? 'sent' : 'received'}`)}
        actions={sentTab && <ButtonLink href={ROUTES.dataRequest}>{t('progress.action.sent')}</ButtonLink>}
      />
    );
  }

  const closeApprove = () => {
    setApproving(null);
    approve.reset();
  };
  const rank = (req: DataRequest) => (requestStage(req) === 'SUBMITTED' ? 0 : 1);
  const shown = openRequests.sort((a, b) => rank(a) - rank(b) || b.createdAt.localeCompare(a.createdAt)).slice(0, CARD_LIMIT);
  const ownBlocked = identifierVerified ? null : t('common.ownVerificationRequired', { ns: 'onboarding' });

  return (
    <>
      {query.isError && <QueryState query={query} ns="onboarding">{() => null}</QueryState>}
      <ResponsiveGrid variant="boxes">
        {shown.map((req) => {
          const relation = supplyStatusPresentation(req.supplyStatus);
          const done = req.items.filter((i) => i.status === 'DONE').length;
          const submitted = requestStage(req) === 'SUBMITTED';
          const notReady = submitted ? ownBlocked : t('common.approveHint', { ns: 'onboarding' });
          const progress = t(sentTab ? 'partnerData.doneCountSent' : 'partnerData.doneCount', { done, count: req.items.length }) +
            (req.items.length > ITEM_LIMIT ? ' · ' + t('partnerData.moreItems', { count: req.items.length - ITEM_LIMIT }) : '');
          return (
            <article key={req.id} className={styles.card} aria-label={req.company.name}>
              <div className={styles.head}>
                <h4 className={styles.name + ' u-preview-title'}><CompanyName name={req.company.name} identifierStatus={req.company.identifierStatus} validity={req.company.validity} /></h4>
                <StatusChip tone={relation.tone}>{t(relation.label)}</StatusChip>
              </div>
              <p className={styles.role}>{t(sentTab ? 'partnerData.role.owner' : 'partnerData.role.requester')}</p>
              <ul className={styles.items}>
                {req.items.slice(0, ITEM_LIMIT).map((i) => (
                  <li key={i.id}>
                    <span className="u-preview-title">
                      <DataItemName item={i} />
                    </span>
                    <span className={styles.itemStatus}>{t(sentTab && (i.status === 'DONE' || i.status === 'MISSING') ? `onboarding:status.sent.${i.status}` : `onboarding:status.data.${i.status}`)}</span>
                  </li>
                ))}
              </ul>
              <div className={styles.summary}>
                <span className="u-muted u-preview-title" title={progress}>{progress}</span>
                <strong className={styles.state}>{t(`partnerData.state.${submitted ? 'ALL_DONE' : 'IN_PROGRESS'}`)}</strong>
              </div>
              <div className={styles.actions} data-review={sentTab || undefined}>
                <ButtonLink
                  size="small"
                  variant="secondary"
                  fullWidth
                  wrap
                  href={linkTargetPath({ type: sentTab ? 'SENT_DATA' : 'RECEIVED_DATA', id: req.id })}
                  aria-label={`${req.company.name} ${t('partnerData.detail')}`}
                >
                  {t('partnerData.detail')}
                </ButtonLink>
                {sentTab && (
                  <div className={styles.reviewActions}>
                    <Button size="small" variant="tertiary" className="u-danger" fullWidth wrap disabledReason={notReady} onClick={() => setReturning(req)}>
                      {t('onboarding:returned.action')}
                    </Button>
                    <Button size="small" fullWidth wrap disabledReason={notReady} onClick={() => setApproving(req)}>
                      {t('partnerData.approve')}
                    </Button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </ResponsiveGrid>
      {returning && <ReturnRequestModal request={returning} onClose={() => setReturning(null)} />}
      {approving && (
        <ConfirmModal
          open
          onClose={closeApprove}
          onConfirm={() => approve.mutate(approving.id, { onSuccess: closeApprove })}
          tone="primary"
          title={t('verification.confirmTitle', { ns: 'onboarding', company: approving.company.name })}
          confirmLabel={t('verification.approve', { ns: 'onboarding' })}
          cancelLabel={t('verification.cancel', { ns: 'onboarding' })}
          busy={approve.isPending}
          busyLabel={t('state.submitting', { ns: 'common' })}
          confirmDisabled={blocksSubmit(approve.error)}
        >
          {t('verification.confirmBody', { ns: 'onboarding' })}
          <ErrorAlert error={approve.error} ns="onboarding" />
        </ConfirmModal>
      )}
    </>
  );
}
