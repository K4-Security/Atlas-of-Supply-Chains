import Link from "next/link";
import { useTranslation } from "react-i18next";

import { linkTargetPath } from "@/shared/config/linkTarget";
import { CompanyName } from '@/component/company/CompanyName';
import { DisconnectButton } from '@/component/connection/DisconnectButton';
import { useIdentityValid, useIdentifierVerified } from '@/component/identifier/IdentifierBanner';
import { Button } from "@/shared/ui/Button";
import { ButtonLink } from "@/shared/ui/Button/ButtonLink";
import { useDataRequestModalStore } from "@/store/onboardingStore";

import type { NetworkNode } from "@/schema/network";

const dataBlockedReason = (node: NetworkNode, identifierVerified: boolean, identityValid: boolean) =>
  node.tier !== 1
    ? "tier2"
    : !identifierVerified
      ? "ownVerificationRequired"
      : !identityValid
        ? "ourExpired"
        : node.status !== "CONNECTED"
          ? "notConnected"
          : node.identifierStatus !== "VERIFIED"
            ? "partnerVerificationRequired"
            : node.validity !== "VALID"
              ? "partnerExpired"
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
  const { t } = useTranslation([
    "network",
    "connection",
    "company",
    "onboarding",
    "chat",
  ]);
  const openDataRequest = useDataRequestModalStore((s) => s.show);
  const identifierVerified = useIdentifierVerified();
  const direct = node.direct;
  const identityValid = useIdentityValid();
  const blocked = dataBlockedReason(node, identifierVerified, identityValid);
  const relation = direct?.status ?? null;

  return (
    <div className="u-stack">
      <dl className="u-fields">
        <dt>{t("company:registration.field.name")}</dt>
        <dd>
          <CompanyName name={node.name} identifierStatus={node.identifierStatus} validity={node.validity} />
        </dd>
        <dt>{t("company:search.identifier.did")}</dt>
        <dd>
          <span className="u-break">{node.did ?? "—"}</span>
        </dd>
      </dl>
      <Button variant="link" className="u-self-start" aria-haspopup="dialog" aria-label={t("company:search.viewDetailOf", { name: node.name })} onClick={onDetail}>
        {t("company:search.viewDetail")}
      </Button>

      <div className="u-stack-sm">
        {relation === "REQUESTED" && direct && (
          <p className="u-box u-small">
            {t(
              direct.direction === "SENT"
                ? "detail.waitingSent"
                : "detail.waitingReceived",
            )}{" "}
            <Link
              className="u-link"
              href={linkTargetPath({
                  type:
                    direct.direction === "SENT"
                      ? "SENT_CONNECTION"
                      : "RECEIVED_CONNECTION",
                  id: direct.connectionId,
                })}
            >
              {t("detail.viewRequest")}
            </Link>
          </p>
        )}
        {relation === "REJECTED" && direct && (
          <ButtonLink
            variant="link"
            className="u-self-start"
            href={linkTargetPath({
                type:
                  direct.direction === "SENT"
                    ? "SENT_CONNECTION"
                    : "RECEIVED_CONNECTION",
                id: direct.connectionId,
              })}
          >
            {t("detail.viewRejected")}
          </ButtonLink>
        )}
        {node.tier === 2 && !direct && (
          <Button
            variant="secondary"
            fullWidth
            wrap
            disabledReason={
              !identifierVerified
                ? t("company:search.reason.ownVerificationRequired")
                : !identityValid
                  ? t("company:search.reason.ourExpired")
                  : node.identifierStatus !== "VERIFIED"
                    ? t("company:search.reason.partnerVerificationRequired")
                    : node.validity !== "VALID"
                      ? t("company:search.reason.partnerExpired")
                      : null
            }
            onClick={() => onRequest(node)}
          >
            {t("detail.directRequest")}
          </Button>
        )}
        {blocked ? (
          <Button fullWidth wrap disabledReason={t(`detail.blocked.${blocked}`)}>
            {t("detail.dataRequest")}
          </Button>
        ) : (
          <Button fullWidth wrap onClick={() => openDataRequest({ partnerId: node.id })}>
            {t("detail.dataRequest")}
          </Button>
        )}
        {relation === "CONNECTED" && (
          <Button variant="secondary" fullWidth wrap onClick={onChat}>
            {t("chat:open")}
          </Button>
        )}
        {relation === "CONNECTED" && direct && (
          <DisconnectButton
            connectionId={direct.connectionId}
            companyName={node.name}
            fullWidth
          />
        )}
      </div>
    </div>
  );
}
