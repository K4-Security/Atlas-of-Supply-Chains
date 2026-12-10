"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { useSupplyNetworkQuery } from "@/query/network";
import { useBreakpoint } from "@/shared/hooks/useBreakpoint";
import { Page } from "@/layout/Page";
import { Card } from "@/shared/ui/Card";
import { QueryState } from "@/shared/ui/QueryState";
import { Skeleton } from "@/shared/ui/Skeleton";
import { Tabs } from "@/shared/ui/Tabs";

import { NETWORK_DIRECTIONS, type NetworkDirection } from "@/constants/network";
import { NetworkDetail } from "../NetworkDetail";
import { SupplyNetworkGraph } from "../SupplyNetworkGraph";
import styles from "./NetworkMapPage.module.css";

export function NetworkMapPage() {
  const { t } = useTranslation(["network", "connection", "company", "common"]);
  const [direction, setDirection] = useState<NetworkDirection>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const query = useSupplyNetworkQuery();
  const onSelect = useCallback((id: string) => setSelectedId(id), []);
  const selected = query.data?.nodes.find((n) => n.id === selectedId) ?? null;
  const bp = useBreakpoint();
  const detailRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (selectedId && bp === "mobile")
      detailRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [selectedId, bp]);

  return (
    <Page title={query.data ? t("heading", { company: query.data.me.name }) : t("title")} description={t("description")}>
      <Tabs
        label={t("direction.label")}
        items={NETWORK_DIRECTIONS.map((d) => ({
          value: d,
          label: t(`direction.${d}`),
        }))}
        value={direction}
        onChange={setDirection}
      >
        <div className={styles.layout}>
          <Card>
            <QueryState query={query} ns="network" skeleton={<Skeleton variant="block" height={480} />}>
              {(data) => (
              <SupplyNetworkGraph
                network={data}
                size="full"
                direction={direction}
                selectedId={selectedId}
                onSelect={onSelect}
              />
              )}
            </QueryState>
          </Card>

          <div ref={detailRef} className="u-scroll-margin">
            <Card title={t("detail.title")}>
              <NetworkDetail node={selected} />
            </Card>
          </div>
        </div>
      </Tabs>
    </Page>
  );
}
