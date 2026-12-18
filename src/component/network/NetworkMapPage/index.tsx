'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';

import { useSupplyNetworkQuery, useSupplyNetworkSearchQuery } from '@/query/network';
import { useBreakpoint } from '@/shared/hooks/useBreakpoint';
import { Page } from '@/layout/Page';
import { Card } from '@/shared/ui/Card';
import { ErrorState } from '@/shared/ui/ErrorState';
import { QueryState } from '@/shared/ui/QueryState';
import { Skeleton } from '@/shared/ui/Skeleton';
import { Tabs } from '@/shared/ui/Tabs';

import { DIRECTION_SIDE, NETWORK_DIRECTIONS, type NetworkDirection } from '@/constants/network';
import type { NetworkNode } from '@/schema/network';
import { NetworkDetail } from '../NetworkDetail';
import { SupplyNetworkGraph } from '../SupplyNetworkGraph';
import styles from './NetworkMapPage.module.css';

export function NetworkMapPage() {
  const t = useTranslations('network');
  const tCommon = useTranslations('common');
  const [direction, setDirection] = useState<NetworkDirection>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const query = useSupplyNetworkQuery();
  // The first display draws the whole network; a direction asks the API for its side and replaces only the nodes.
  const filtered = useSupplyNetworkSearchQuery({ q: '', side: DIRECTION_SIDE[direction] }, direction !== 'all');
  const applied = direction === 'all' ? query.data : filtered.data;
  const [shown, setShown] = useState<{ direction: NetworkDirection; nodes: NetworkNode[] } | null>(null);
  if (applied && (shown?.direction !== direction || shown.nodes !== applied.nodes))
    setShown({ direction, nodes: applied.nodes });
  const filtering = direction !== 'all' && !filtered.data;
  const selected = query.data?.nodes.find((n) => n.id === selectedId) ?? null;
  const bp = useBreakpoint();
  const detailRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (selectedId && bp === 'mobile') detailRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [selectedId, bp]);

  return (
    <Page
      title={query.data ? t('heading', { company: query.data.me.name }) : t('title')}
      description={t('description')}
    >
      <Tabs
        label={t('direction.label')}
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
              {(data) =>
                filtering && filtered.isError ? (
                  <ErrorState error={filtered.error} ns="network" onRetry={() => void filtered.refetch()} />
                ) : (
                  <div className="u-stack-sm" aria-busy={filtering || undefined}>
                    {filtering && (
                      <p role="status" className="u-small u-muted">
                        {tCommon('state.loading')}
                      </p>
                    )}
                    <SupplyNetworkGraph
                      network={data}
                      nodes={shown?.nodes}
                      size="full"
                      direction={shown?.direction ?? 'all'}
                      selectedId={selectedId}
                      onSelect={setSelectedId}
                    />
                  </div>
                )
              }
            </QueryState>
          </Card>

          <div ref={detailRef} className="u-scroll-margin">
            <Card title={t('detail.title')}>
              <NetworkDetail node={selected} />
            </Card>
          </div>
        </div>
      </Tabs>
    </Page>
  );
}
