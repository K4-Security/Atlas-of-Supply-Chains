'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';

import { ROUTES } from '@/shared/config';
import { useBreakpoint } from '@/shared/hooks/useBreakpoint';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import { Modal } from '@/shared/ui/Modal';
import { StateView } from '@/shared/ui/StateView';
import { Tabs } from '@/shared/ui/Tabs';

import { NETWORK_STATUS } from '@/constants/network';
import { NetworkDetail } from '../NetworkDetail';
import { EDGE_STYLE } from './layout';
import styles from './SupplyNetworkGraph.module.css';
import { NetworkList } from './NetworkList';
import { GraphCanvas } from './GraphCanvas';

import type { SupplyNetworkGraphProps } from './types';

export type { SupplyNetworkGraphProps } from './types';

export function SupplyNetworkGraph(props: SupplyNetworkGraphProps) {
  const t = useTranslations('network');
  const tCommon = useTranslations('common');
  const bp = useBreakpoint();
  const { network, nodes: shown = network.nodes, direction = 'all' } = props;
  const [big, setBig] = useState(false);
  const [phoneView, setPhoneView] = useState<'map' | 'list'>('map');
  const expandable = props.size !== 'large';
  const [bigSelected, setBigSelected] = useState<string | null>(null);
  const openBig = (id?: string | null) => {
    setBigSelected(id ?? props.selectedId ?? null);
    setBig(true);
  };
  const onSelect = props.onSelect ?? (expandable ? (id: string) => openBig(id) : undefined);
  const selectInBig = (id: string) => {
    setBigSelected(id);
    props.onSelect?.(id);
  };

  const graph = <GraphCanvas {...props} onSelect={onSelect} onExpand={expandable ? () => openBig() : undefined} />;

  // With no partners yet the map still shows your own company, with the empty hint below it.
  if (shown.length === 0) {
    return (
      <div className={`u-stack ${styles.root}`} data-size={props.size}>
        {graph}
        {direction !== 'all' && network.nodes.length > 0 ? (
          <StateView title={t(`emptySide.${direction}`)} description={t('emptySideHint')} />
        ) : (
          <StateView
            title={t('empty')}
            description={t('emptyHint')}
            actions={<ButtonLink href={ROUTES.companySearch}>{t('emptyAction')}</ButtonLink>}
          />
        )}
      </div>
    );
  }

  return (
    <div className={`u-stack ${styles.root}`} data-size={props.size}>
      {bp === 'mobile' ? (
        <Tabs
          variant="segmented"
          label={t('view.label')}
          items={[
            { value: 'map', label: t('view.map') },
            { value: 'list', label: t('view.list') },
          ]}
          value={phoneView}
          onChange={setPhoneView}
        >
          {phoneView === 'map' ? (
            graph
          ) : (
            <NetworkList nodes={shown} direction={direction} selectedId={props.selectedId} onSelect={onSelect} />
          )}
        </Tabs>
      ) : (
        graph
      )}
      <Legend />
      {expandable && (
        <Modal
          open={big}
          onClose={() => setBig(false)}
          title={t('heading', { company: network.me.name })}
          closeLabel={tCommon('action.close')}
          size="large"
        >
          {big && (
            <div className="u-text">
              <SupplyNetworkGraph
                {...props}
                size="large"
                selectedId={bigSelected}
                onSelect={selectInBig}
                onDeselect={() => setBigSelected(null)}
                detail={
                  bigSelected ? (
                    <NetworkDetail
                      node={network.nodes.find((n) => n.id === bigSelected) ?? null}
                      onLeave={() => setBig(false)}
                    />
                  ) : undefined
                }
              />
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}

function Legend() {
  const t = useTranslations('network');
  const tConnection = useTranslations('connection');
  return (
    <ul className={styles.legend} aria-label={t('legend')}>
      {NETWORK_STATUS.map((s) => (
        <li key={s} className={styles.legendItem}>
          <svg width="24" height="8" aria-hidden="true">
            <line
              x1="0"
              y1="4"
              x2="24"
              y2="4"
              stroke={EDGE_STYLE[s].stroke}
              strokeWidth={EDGE_STYLE[s].width}
              strokeDasharray={EDGE_STYLE[s].dashes?.join(' ')}
            />
          </svg>
          {tConnection(`status.supply.${s}`)}
        </li>
      ))}
      <li className={styles.legendItem}>
        <span className={styles.maskSample} aria-hidden="true">
          ***
        </span>
        {t('legendPrivate')}
      </li>
    </ul>
  );
}
