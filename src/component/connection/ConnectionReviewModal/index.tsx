'use client';

import { Fragment, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useDemoMessage } from '@/hooks/demoMessage';
import { runtimeKey } from '@/i18n/runtimeKey';

import { CompanyName } from '@/component/company/CompanyName';
import { IdentifierStatusChip } from '@/component/identifier/IdentifierStatusChip';
import { useIdentityValid, useIdentifierVerified } from '@/hooks/identifier';
import { useCompanyDetailQuery } from '@/query/company';
import { useConnectionQuery } from '@/query/connection';
import { useFormatDate } from '@/shared/hooks/useFormatDate';
import { Button } from '@/shared/ui/Button';
import { isGone } from '@/shared/lib/errorCause';
import { Modal } from '@/shared/ui/Modal';
import { QueryState } from '@/shared/ui/QueryState';
import { StatusChip } from '@/shared/ui/StatusChip';
import { useConnectionReviewStore } from '@/store/connectionStore';

import type { ConnectionRow } from '@/schema/connection';
import { StatusCell } from '../ConnectionCells';
import { ConnectionRequestModal } from '../ConnectionRequestModal';
import { ReviseConnectionModal } from '../ConnectionRequestsPage/ReviseConnectionModal';
import { DisconnectButton } from '../DisconnectButton';
import { WithdrawButton } from '../WithdrawButton';
import { ConnectionDecisionModal } from './ConnectionDecisionModal';
import { usePathname } from '@/i18n/navigation';

export function ConnectionReviewHost() {
  const { connectionId, close } = useConnectionReviewStore();
  const [decision, setDecision] = useState<{ row: ConnectionRow; mode: 'accept' | 'reject' } | null>(null);
  // Revise and Resend request for a sent request open from the details instead of the table row.
  const [followUp, setFollowUp] = useState<{ row: ConnectionRow; mode: 'revise' | 'again' } | null>(null);
  const pathname = usePathname();
  useEffect(
    () => () => {
      close();
      setDecision(null);
      setFollowUp(null);
    },
    [pathname, close],
  );
  return (
    <>
      {connectionId && (
        <ConnectionReviewModal
          key={connectionId}
          connectionId={connectionId}
          onClose={close}
          onDecide={(row, mode) => {
            close();
            setDecision({ row, mode });
          }}
          onFollowUp={(row, mode) => {
            close();
            setFollowUp({ row, mode });
          }}
        />
      )}
      {followUp?.mode === 'revise' && (
        <ReviseConnectionModal key={followUp.row.id} revision={followUp.row} onClose={() => setFollowUp(null)} />
      )}
      <ConnectionRequestModal
        company={followUp?.mode === 'again' ? followUp.row.company : null}
        onClose={() => setFollowUp(null)}
      />
      {decision && (
        <ConnectionDecisionModal
          key={`${decision.row.id}-${decision.mode}`}
          row={decision.row}
          mode={decision.mode}
          onClose={() => setDecision(null)}
        />
      )}
    </>
  );
}

type ReviewModalProps = {
  connectionId: string;
  onClose: () => void;
  onDecide: (row: ConnectionRow, mode: 'accept' | 'reject') => void;
  onFollowUp: (row: ConnectionRow, mode: 'revise' | 'again') => void;
};

function ConnectionReviewModal({ connectionId, onClose, onDecide, onFollowUp }: ReviewModalProps) {
  const demoMessage = useDemoMessage();
  const t = useTranslations('connection');
  const tCompany = useTranslations('company');
  const tCommon = useTranslations('common');
  const formatDate = useFormatDate();
  const identifierVerified = useIdentifierVerified();
  const query = useConnectionQuery(connectionId);
  const row = isGone(query.error) ? undefined : query.data;
  const companyQuery = useCompanyDetailQuery(row?.company.id ?? null);
  const company = companyQuery.data;
  const pending = row?.direction === 'RECEIVED' && row.status === 'REQUESTED';
  const identityValid = useIdentityValid();
  const identifierReason = identifierVerified ? null : t('verificationRequired');
  const acceptReason =
    identifierReason ??
    (!identityValid
      ? t('error.IDENTITY_EXPIRED')
      : row?.company.identifierStatus !== 'VERIFIED'
        ? t('error.PARTNER_IDENTIFIER_VERIFICATION_REQUIRED')
        : row.company.validity !== 'VALID'
          ? t('error.PARTNER_IDENTITY_EXPIRED')
          : null);
  const type = row?.type
    ? `${t(`type.${row.type}`)}${row.type === 'OTHER' && row.otherType ? ` · ${row.otherType}` : ''}`
    : null;
  const withdrawable = row?.direction === 'SENT' && row.status === 'REQUESTED';
  const sentFollowUp = row?.direction === 'SENT' && (row.canRevise || row.canRequestAgain);

  return (
    <Modal
      open
      onClose={onClose}
      size="wide"
      title={
        row
          ? t(row.direction === 'RECEIVED' ? 'review.titleReceived' : 'review.titleSent', { company: row.company.name })
          : t('review.title')
      }
      closeLabel={tCommon('action.close')}
      footer={
        row &&
        (pending ? (
          <>
            <Button
              variant="tertiary"
              className="u-danger"
              disabledReason={identifierReason}
              onClick={() => onDecide(row, 'reject')}
            >
              {t('action.reject')}
            </Button>
            <Button disabledReason={acceptReason} onClick={() => onDecide(row, 'accept')}>
              {t('action.accept')}
            </Button>
          </>
        ) : withdrawable || sentFollowUp ? (
          <>
            {withdrawable && <WithdrawButton connectionId={row.id} companyName={row.company.name} onDone={onClose} />}
            {row.canRevise ? (
              <Button disabledReason={acceptReason} onClick={() => onFollowUp(row, 'revise')}>
                {t('sent.revise')}
              </Button>
            ) : row.canRequestAgain ? (
              <Button disabledReason={acceptReason} onClick={() => onFollowUp(row, 'again')}>
                {t('sent.requestAgain')}
              </Button>
            ) : null}
          </>
        ) : row.status === 'CONNECTED' ? (
          <DisconnectButton connectionId={row.id} companyName={row.company.name} />
        ) : null)
      }
    >
      <QueryState
        query={query}
        ns="connection"
        errorActions={
          <Button variant="secondary" onClick={onClose}>
            {tCommon('action.close')}
          </Button>
        }
      >
        {(row) => (
          <div className="u-stack u-text">
            <section className="u-stack-sm" aria-labelledby="review-company">
              <h3 id="review-company" className="u-heading">
                {t(row.direction === 'RECEIVED' ? 'review.company' : 'review.companySent')}
              </h3>
              <dl className="u-fields u-fields-wide">
                <dt>{tCompany('registration.field.name')}</dt>
                <dd>
                  <CompanyName
                    name={row.company.name}
                    identifierStatus={row.company.identifierStatus}
                    validity={row.company.validity}
                  />
                </dd>
                {(['did', 'lei', 'gln'] as const).map((k) => (
                  <Fragment key={k}>
                    <dt>{tCompany(`search.identifier.${k}`)}</dt>
                    <dd className="u-break">{(k === 'did' ? row.company.did : company?.[k]) ?? '—'}</dd>
                  </Fragment>
                ))}
                <dt>{t('review.identifier')}</dt>
                <dd>
                  <IdentifierStatusChip status={row.company.identifierStatus} validity={row.company.validity} />
                </dd>
              </dl>
            </section>

            <section className="u-stack-sm" aria-labelledby="review-request">
              <h3 id="review-request" className="u-heading">
                {t('detail.title')}
              </h3>
              <dl className="u-fields u-fields-wide">
                <dt>{t('detail.type')}</dt>
                <dd>{type ?? '—'}</dd>
                <dt>{t('detail.date')}</dt>
                <dd>{formatDate(row.createdAt, true)}</dd>
                <dt>{t('detail.message')}</dt>
                <dd className="u-pre">{demoMessage(row.message) ?? t('detail.noMessage')}</dd>
                <dt>{t('review.status')}</dt>
                <dd>
                  <StatusCell row={row} />
                </dd>
                <ResultFields row={row} />
              </dl>
            </section>
          </div>
        )}
      </QueryState>
    </Modal>
  );
}

function ResultFields({ row }: { row: ConnectionRow }) {
  const demoMessage = useDemoMessage();
  const t = useTranslations('connection');
  const tCommon = useTranslations('common');
  const formatDate = useFormatDate();
  if (row.disconnected) {
    return (
      <>
        <dt>{t('review.disconnectedAt')}</dt>
        <dd>
          {t(row.disconnected.byUs ? 'disconnect.byUs' : 'disconnect.byThem', {
            date: formatDate(row.disconnected.at, true),
          })}
        </dd>
      </>
    );
  }
  if (row.status === 'CONNECTED') {
    return (
      <>
        <dt>{t('review.connectedAt')}</dt>
        <dd>{formatDate(row.decidedAt ?? row.createdAt, true)}</dd>
      </>
    );
  }
  if (row.status !== 'REJECTED') return null;
  return (
    <>
      <dt>{t('review.rejectedAt')}</dt>
      <dd>{row.decidedAt ? formatDate(row.decidedAt, true) : '—'}</dd>
      {row.decision && (
        <>
          <dt>{t('result.reasonTitle')}</dt>
          <dd>
            <StatusChip tone={row.decision.kind === 'NEEDS_INFO' ? 'caution' : 'danger'}>
              {t(`result.kind.${row.decision.kind}`)}
            </StatusChip>{' '}
            {t.has(runtimeKey(`rejectReason.${row.decision.reason}`))
              ? t(runtimeKey(`rejectReason.${row.decision.reason}`))
              : tCommon('action.reasonUnavailable')}
          </dd>
          {row.decision.message && (
            <>
              <dt>{t('review.rejectMessage')}</dt>
              <dd className="u-pre">{demoMessage(row.decision.message)}</dd>
            </>
          )}
        </>
      )}
    </>
  );
}

export { ConnectionDecisionModal } from './ConnectionDecisionModal';
