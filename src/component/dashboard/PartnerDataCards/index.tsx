'use client';

import type { UseQueryResult } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslations } from 'next-intl';

import { useIdentifierVerified } from '@/hooks/identifier';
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
  const t = useTranslations('dashboard');
  const tOnboarding = useTranslations('onboarding');
  const tCommon = useTranslations('common');
  const tConnection = useTranslations('connection');
  const identifierVerified = useIdentifierVerified();
  const approve = useApproveDataRequestMutation();
  const [approving, setApproving] = useState<DataRequest | null>(null);
  const [returning, setReturning] = useState<DataRequest | null>(null);
  const sentTab = tab === 'requestedByMe';

  if (!query.data || isGone(query.error))
    return (
      <QueryState query={query} ns="onboarding" skeleton={<Skeleton variant="block" height={180} />}>
        {() => null}
      </QueryState>
    );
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
  const shown = openRequests.slice(0, CARD_LIMIT);
  const ownBlocked = identifierVerified ? null : tOnboarding('common.ownVerificationRequired');

  return (
    <>
      {query.isError && (
        <QueryState query={query} ns="onboarding">
          {() => null}
        </QueryState>
      )}
      <ResponsiveGrid variant="boxes">
        {shown.map((req) => {
          const relation = supplyStatusPresentation(req.supplyStatus);
          const done = req.items.filter((i) => i.status === 'DONE').length;
          const submitted = requestStage(req) === 'SUBMITTED';
          const state = submitted ? 'submitted' : req.returned ? 'returned' : 'requested';
          // Only the company holding the data has work here, so its link names that work.
          const detail = t(
            sentTab || submitted
              ? 'partnerData.detail'
              : `partnerData.action.${req.returned ? 'returned' : 'requested'}`,
          );
          const notReady = submitted ? ownBlocked : tOnboarding('common.approveHint');
          const progress =
            t(sentTab ? 'partnerData.doneCountSent' : 'partnerData.doneCount', { done, count: req.items.length }) +
            (req.items.length > ITEM_LIMIT
              ? ' · ' + t('partnerData.moreItems', { count: req.items.length - ITEM_LIMIT })
              : '');
          return (
            <article key={req.id} className={styles.card} aria-label={req.company.name}>
              <div className={styles.head}>
                <h4 className={styles.name + ' u-preview-title'}>
                  <CompanyName
                    name={req.company.name}
                    identifierStatus={req.company.identifierStatus}
                    validity={req.company.validity}
                  />
                </h4>
                <StatusChip tone={relation.tone}>{tConnection(relation.label)}</StatusChip>
              </div>
              <p className={styles.role}>{t(sentTab ? 'partnerData.role.owner' : 'partnerData.role.requester')}</p>
              <ul className={styles.items}>
                {req.items.slice(0, ITEM_LIMIT).map((i) => (
                  <li key={i.id}>
                    <span className="u-preview-title">
                      <DataItemName item={i} />
                    </span>
                    <span className={styles.itemStatus}>
                      {tOnboarding(
                        sentTab && (i.status === 'DONE' || i.status === 'MISSING')
                          ? `status.sent.${i.status}`
                          : `status.data.${i.status}`,
                      )}
                    </span>
                  </li>
                ))}
              </ul>
              <div className={styles.summary}>
                <span className="u-muted u-preview-title" title={progress}>
                  {progress}
                </span>
                <strong className={styles.state}>
                  {t(`partnerData.state.${sentTab ? 'sent' : 'received'}.${state}`)}
                </strong>
              </div>
              <div className={styles.actions} data-review={sentTab || undefined}>
                <ButtonLink
                  size="small"
                  variant="secondary"
                  fullWidth
                  wrap
                  href={linkTargetPath({ type: sentTab ? 'SENT_DATA' : 'RECEIVED_DATA', id: req.id })}
                  aria-label={`${req.company.name} ${detail}`}
                >
                  {detail}
                </ButtonLink>
                {sentTab && (
                  <div className={styles.reviewActions}>
                    <Button
                      size="small"
                      variant="tertiary"
                      className="u-danger"
                      fullWidth
                      wrap
                      disabledReason={notReady}
                      onClick={() => setReturning(req)}
                    >
                      {tOnboarding('returned.action')}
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
          title={tOnboarding('verification.confirmTitle', { company: approving.company.name })}
          confirmLabel={tOnboarding('verification.approve')}
          cancelLabel={tOnboarding('verification.cancel')}
          busy={approve.isPending}
          busyLabel={tCommon('state.submitting')}
          confirmDisabled={blocksSubmit(approve.error)}
        >
          {tOnboarding('verification.confirmBody')}
          <ErrorAlert error={approve.error} ns="onboarding" />
        </ConfirmModal>
      )}
    </>
  );
}
