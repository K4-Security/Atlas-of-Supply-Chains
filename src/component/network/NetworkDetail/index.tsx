"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";

import { useChatStore } from '@/store/chatStore';
import { useCompanyDetailStore } from '@/store/companyStore';
import { ConnectionRequestModal } from '@/component/connection/ConnectionRequestModal';

import type { NetworkNode } from "@/schema/network";
import { DetailPanel } from './NetworkDetailPanel';

/** onLeave closes a surrounding map modal before the chat or the company detail modal opens. */
export function NetworkDetail({ node, onLeave }: { node: NetworkNode | null; onLeave?: () => void }) {
  const { t } = useTranslation("network");
  const openChat = useChatStore((s) => s.showCompany);
  const showDetail = useCompanyDetailStore((s) => s.show);
  const [requesting, setRequesting] = useState<NetworkNode | null>(null);
  return (
    <>
      {node?.masked ? (
        <p className="u-empty">{t("detail.masked")}</p>
      ) : node ? (
        <DetailPanel
          node={node}
          onRequest={setRequesting}
          onChat={() => {
            onLeave?.();
            openChat(node.id);
          }}
          onDetail={() => {
            onLeave?.();
            showDetail(node.id);
          }}
        />
      ) : (
        <p className="u-empty">{t("detail.empty")}</p>
      )}
      <ConnectionRequestModal company={requesting} onClose={() => setRequesting(null)} />
    </>
  );
}
