'use client';

import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { companyListPath } from '@/shared/config/linkTarget';
import { useChatStore } from '@/store/chatStore';
import type { ConnectionDirection } from '@/constants/connection';
import { identifierDisplay, isActiveIdentifierItem } from '@/constants/identifier';
import type { DataRequestDirection } from '@/constants/onboarding';
import { useCompanyDetailQuery, useSendIdentifierNoticeMutation } from '@/query/company';
import { useCountryName } from '@/shared/hooks/useCountryName';
import { useFormatDate } from '@/shared/hooks/useFormatDate';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import { ErrorAlert } from '@/shared/ui/ErrorAlert';
import { ChatIcon } from '@/shared/ui/icons';
import { Modal } from '@/shared/ui/Modal';
import { QueryState } from '@/shared/ui/QueryState';
import { useDataRequestModalStore } from '@/store/onboardingStore';
import { useToastStore } from '@/shared/ui/Toast';

import { formatBusinessNumber } from '@/constants/company';
import type { CompanyDetail, SearchCompany } from '@/schema/company';
import { IdentifierCell, RelationCell, useRequestReason } from './CompanySearchPage/CompanyCells';

type CompanyDetailModalProps = {
  companyId: string | null;
  onClose: () => void;
  onRequest: (company: SearchCompany) => void;
  /** Renders the disconnect action for a connected company. Supplied by the connection domain. */
  renderDisconnect?: (connectionId: string, companyName: string) => ReactNode;
  /** Off where the row that opened the details already has Request data, so the footer keeps Chat only. */
  dataRequest?: boolean;
};

export function CompanyDetailModal({ companyId, onClose, onRequest, renderDisconnect, dataRequest = true }: CompanyDetailModalProps) {
  const { t } = useTranslation(['company', 'connection', 'common', 'chat']);
  const query = useCompanyDetailQuery(companyId);
  const company = query.error ? undefined : query.data;
  const countryName = useCountryName();

  return (
    <Modal
      open={Boolean(companyId)}
      onClose={onClose}
      size="wide"
      title={company?.name || t('detail.title')}
      closeLabel={t('action.close', { ns: 'common' })}
      footer={company && <DetailActions company={company} onClose={onClose} onRequest={onRequest} renderDisconnect={renderDisconnect} dataRequest={dataRequest} />}
    >
      <QueryState
        query={query}
        ns="company"
        errorActions={
          <Button variant="secondary" onClick={onClose}>
            {t('action.close', { ns: 'common' })}
          </Button>
        }
      >
        {(c) => (
          <div className="u-sections">
            <section aria-label={t('detail.profile')}>
              <dl className="u-fields u-fields-wide">
                <dt>{t('registration.field.businessNumber')}</dt>
                <dd>{c.businessNumber ? (c.country === 'KR' ? formatBusinessNumber(c.businessNumber) : c.businessNumber) : '—'}</dd>
                <Field label={t('registration.field.representativeName')} value={c.representativeName} />
                <Field label={t('registration.field.country')} value={countryName(c.country)} />
                <Field label={t('registration.field.address')} value={c.address} />
              </dl>
            </section>
            <IdentifierSection company={c} />
            <ConnectionSection company={c} onNavigate={onClose} />
            <OnboardingSection company={c} onNavigate={onClose} />
          </div>
        )}
      </QueryState>
    </Modal>
  );
}

function DetailActions({ company: c, onClose, onRequest, renderDisconnect, dataRequest }: { company: CompanyDetail } & Pick<CompanyDetailModalProps, 'onClose' | 'onRequest' | 'renderDisconnect' | 'dataRequest'>) {
  const { t } = useTranslation(['company', 'chat']);
  const reason = useRequestReason()(c);
  const openChat = useChatStore((s) => s.showCompany);
  const openDataRequest = useDataRequestModalStore((s) => s.show);
  if (c.relation === 'CONNECTED') {
    return (
      <>
        {c.connectionId && renderDisconnect?.(c.connectionId, c.name)}
        <Button
          variant="secondary"
          aria-label={t('chat:window.title', { name: c.name })}
          onClick={() => {
            onClose();
            openChat(c.id);
          }}
        >
          <ChatIcon aria-hidden="true" width={18} height={18} />
          {t('chat:open')}
        </Button>
        {dataRequest && (
          <Button
            disabledReason={reason}
            onClick={() => {
              onClose();
              openDataRequest({ partnerId: c.id });
            }}
          >
            {t('search.dataRequest')}
          </Button>
        )}
      </>
    );
  }
  if (c.relation !== 'NONE' && c.relation !== 'REJECTED') return null;
  return (
    <Button
      disabledReason={reason}
      onClick={() => {
        onClose();
        onRequest(c);
      }}
    >
      {t('search.request')}
    </Button>
  );
}

function Field({ label, value }: { label: string; value: string | null }) {
  return (
    <>
      <dt>{label}</dt>
      <dd className="u-break">{value ?? '—'}</dd>
    </>
  );
}

// Company details carry typed identifier values only; a vLEI credential is shown on the company's own verification page.
const IDENTIFIER_KEY = { LEI: 'lei', DID: 'did', GLN: 'gln' } as const;
const DETAIL_ITEMS = ['LEI', 'DID', 'GLN'] as const;

function IdentifierSection({ company: c }: { company: CompanyDetail }) {
  const { t } = useTranslation(['company', 'identifier']);
  const formatDate = useFormatDate();
  const notice = useSendIdentifierNoticeMutation();
  const showToast = useToastStore((s) => s.show);
  const display = identifierDisplay(c.identifierStatus, c.validity);
  const canNotify = c.relation === 'CONNECTED' && (display === 'FAILED' || display === 'EXPIRED');
  return (
    <section className="u-stack-sm" aria-labelledby="company-detail-identifier">
      <h3 id="company-detail-identifier" className="u-heading">{t('detail.identity')}</h3>
      <div className="u-cluster">
        <IdentifierCell row={c} />
        {c.identifierCheckedAt && <span className="u-small u-muted">{t('detail.identifierCheckedAt', { date: formatDate(c.identifierCheckedAt) })}</span>}
      </div>
      <dl className="u-fields u-fields-wide">
        {DETAIL_ITEMS.filter((item) => isActiveIdentifierItem(item) || c[IDENTIFIER_KEY[item]]).map((item) => (
          <Field key={item} label={t(`identifier:item.${item}`)} value={c[IDENTIFIER_KEY[item]]} />
        ))}
      </dl>
      {canNotify && (
        <div className="u-cluster">
          <Button
            size="small"
            variant="secondary"
            disabled={notice.isPending}
            disabledReason={c.identifierNoticeAt ? t('detail.identifyNotice.sentAt', { date: formatDate(c.identifierNoticeAt) }) : null}
            onClick={() => notice.mutate(c.id, { onSuccess: () => showToast(t('detail.identifyNotice.done', { company: c.name })) })}
          >
            {t('detail.identifyNotice.action')}
          </Button>
        </div>
      )}
      <ErrorAlert error={notice.error} ns="company" />
    </section>
  );
}

function ConnectionSection({ company: c, onNavigate }: { company: CompanyDetail; onNavigate: () => void }) {
  const { t } = useTranslation(['company', 'connection']);
  const formatDate = useFormatDate();
  const requests = c.connections.filter((x) => x.route === 'REQUEST');
  return (
    <section className="u-stack-sm" aria-labelledby="company-detail-connection">
      <h3 id="company-detail-connection" className="u-heading">{t('search.col.relation')}</h3>
      <div className="u-cluster">
        <RelationCell row={c} />
        {c.partnerRelation && <span className="u-small u-muted">{t(`connection:partnerRelation.${c.partnerRelation}`)}</span>}
        {c.route === 'INVITE' && <span className="u-small u-muted">{t('search.route.INVITE')}</span>}
        {c.relationAt && <span className="u-small u-muted">{formatDate(c.relationAt)}</span>}
      </div>
      <div className="u-cluster">
        {(['SENT', 'RECEIVED'] as const).map(
          (direction) =>
            requests.some((x) => x.direction === direction) && (
              <ButtonLink key={direction} size="small" variant="secondary" onClick={onNavigate} href={companyListPath(direction === 'SENT' ? 'SENT_CONNECTION' : 'RECEIVED_CONNECTION', c.id, tabOfConnections(requests, direction))}>
                {t(`detail.openConnection.${direction}`)}
              </ButtonLink>
            ),
        )}
      </div>
    </section>
  );
}

const tabOfConnections = (list: CompanyDetail['connections'], direction: ConnectionDirection) =>
  direction === 'SENT' ? 'all' : list.some((x) => x.direction === 'RECEIVED' && x.status === 'REQUESTED') ? 'pending' : 'done';

function OnboardingSection({ company: c, onNavigate }: { company: CompanyDetail; onNavigate: () => void }) {
  const { t } = useTranslation('company');
  const of = (direction: DataRequestDirection) => c.dataRequests.filter((r) => r.direction === direction);
  return (
    <section className="u-stack-sm" aria-labelledby="company-detail-data">
      <h3 id="company-detail-data" className="u-heading">{t('detail.onboarding')}</h3>
      {c.dataRequests.length === 0 && <p className="u-small u-muted">{t('detail.noData')}</p>}
      <div className="u-cluster">
        {(['SENT', 'RECEIVED'] as const).map((direction) => {
          const list = of(direction);
          return (
            list.length > 0 && (
              <ButtonLink key={direction} size="small" variant="secondary" onClick={onNavigate} href={companyListPath(direction === 'SENT' ? 'SENT_DATA' : 'RECEIVED_DATA', c.id, list.some((r) => r.status === 'OPEN') ? 'open' : 'closed')}>
                {t(`detail.openData.${direction}`, { count: list.length })}
              </ButtonLink>
            )
          );
        })}
      </div>
    </section>
  );
}
