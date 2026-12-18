import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { linkTargetPath } from '@/shared/config/linkTarget';
import { CompanyName } from '@/component/company/CompanyName';
import { DisconnectButton } from '@/component/connection/DisconnectButton';
import { useIdentityValid, useIdentifierVerified } from '@/hooks/identifier';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import { useDataRequestModalStore } from '@/store/onboardingStore';

import type { NetworkNode } from '@/schema/network';

const dataBlockedReason = (node: NetworkNode, identifierVerified: boolean, identityValid: boolean) =>
  node.tier !== 1
    ? 'tier2'
    : !identifierVerified
      ? 'ownVerificationRequired'
      : !identityValid
        ? 'ourExpired'
        : node.status !== 'CONNECTED'
          ? 'notConnected'
          : node.identifierStatus !== 'VERIFIED'
            ? 'partnerVerificationRequired'
            : node.validity !== 'VALID'
              ? 'partnerExpired'
              : null;

export function DetailPanel({
  node,
  onRequest,
  onChat,
  onDetail,
}: {
  node: NetworkNode;
  onRequest: (node: NetworkNode) => void;
  onChat: () => void;
  onDetail: () => void;
}) {
  const t = useTranslations('network');
  const tCompany = useTranslations('company');
  const tChat = useTranslations('chat');
  const openDataRequest = useDataRequestModalStore((s) => s.show);
  const identifierVerified = useIdentifierVerified();
  const direct = node.direct;
  const identityValid = useIdentityValid();
  const blocked = dataBlockedReason(node, identifierVerified, identityValid);
  const relation = direct?.status ?? null;

  return (
    <div className="u-stack">
      <dl className="u-fields">
        <dt>{tCompany('registration.field.name')}</dt>
        <dd>
          <CompanyName name={node.name} identifierStatus={node.identifierStatus} validity={node.validity} />
        </dd>
        <dt>{tCompany('search.identifier.did')}</dt>
        <dd>
          <span className="u-break">{node.did ?? '—'}</span>
        </dd>
      </dl>
      <Button
        variant="link"
        className="u-self-start"
        aria-haspopup="dialog"
        aria-label={tCompany('search.viewDetailOf', { name: node.name })}
        onClick={onDetail}
      >
        {tCompany('search.viewDetail')}
      </Button>

      <div className="u-stack-sm">
        {relation === 'REQUESTED' && direct && (
          <p className="u-box u-small">
            {t(direct.direction === 'SENT' ? 'detail.waitingSent' : 'detail.waitingReceived')}{' '}
            <Link
              className="u-link"
              href={linkTargetPath({
                type: direct.direction === 'SENT' ? 'SENT_CONNECTION' : 'RECEIVED_CONNECTION',
                id: direct.connectionId,
              })}
            >
              {t('detail.viewRequest')}
            </Link>
          </p>
        )}
        {relation === 'REJECTED' && direct && (
          <ButtonLink
            variant="link"
            className="u-self-start"
            href={linkTargetPath({
              type: direct.direction === 'SENT' ? 'SENT_CONNECTION' : 'RECEIVED_CONNECTION',
              id: direct.connectionId,
            })}
          >
            {t('detail.viewRejected')}
          </ButtonLink>
        )}
        {node.tier === 2 && !direct && (
          <Button
            variant="secondary"
            fullWidth
            wrap
            disabledReason={
              !identifierVerified
                ? tCompany('search.reason.ownVerificationRequired')
                : !identityValid
                  ? tCompany('search.reason.ourExpired')
                  : node.identifierStatus !== 'VERIFIED'
                    ? tCompany('search.reason.partnerVerificationRequired')
                    : node.validity !== 'VALID'
                      ? tCompany('search.reason.partnerExpired')
                      : null
            }
            onClick={() => onRequest(node)}
          >
            {t('detail.directRequest')}
          </Button>
        )}
        {blocked ? (
          <Button fullWidth wrap disabledReason={t(`detail.blocked.${blocked}`)}>
            {t('detail.dataRequest')}
          </Button>
        ) : (
          <Button fullWidth wrap onClick={() => openDataRequest({ partnerId: node.id })}>
            {t('detail.dataRequest')}
          </Button>
        )}
        {relation === 'CONNECTED' && (
          <Button variant="secondary" fullWidth wrap onClick={onChat}>
            {tChat('open')}
          </Button>
        )}
        {relation === 'CONNECTED' && direct && (
          <DisconnectButton connectionId={direct.connectionId} companyName={node.name} fullWidth />
        )}
      </div>
    </div>
  );
}
