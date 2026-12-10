'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ROUTES } from '@/shared/config';
import { useBreakpoint } from '@/shared/hooks/useBreakpoint';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import { Modal } from '@/shared/ui/Modal';
import { StateView } from '@/shared/ui/StateView';

import { NETWORK_STATUS } from '@/constants/network';
import { NetworkDetail } from '../NetworkDetail';
import { EDGE_STYLE, visibleNodes } from './layout';
import styles from './SupplyNetworkGraph.module.css';
import { NetworkList } from './NetworkList';
import { GraphCanvas } from './GraphCanvas';

import type { SupplyNetworkGraphProps } from './types';

export type { SupplyNetworkGraphProps } from './types';

export function SupplyNetworkGraph(props: SupplyNetworkGraphProps) {
  const { t } = useTranslation(['network', 'connection', 'company', 'common']);
  const bp = useBreakpoint();
  const { network, direction = 'all' } = props;
  const shown = visibleNodes(network.nodes, direction);
  const [big, setBig] = useState(false);
  const expandable = props.size !== 'large' && bp !== 'mobile';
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

  if (shown.length === 0) {
    return direction !== 'all' && network.nodes.length > 0 ? (
      <StateView title={t(`emptySide.${direction}`)} description={t('emptySideHint')} />
    ) : (
      <StateView title={t('empty')} description={t('emptyHint')} actions={<ButtonLink href={ROUTES.companySearch}>{t('emptyAction')}</ButtonLink>} />
    );
  }

  return (
    <div className={`u-stack ${styles.root}`} data-size={props.size}>
      {bp === 'mobile' ? (
        <NetworkList {...props} nodes={shown} />
      ) : (
        <GraphCanvas {...props} onSelect={onSelect} onExpand={expandable ? () => openBig() : undefined} />
      )}
      <Legend />
      {expandable && (
        <Modal open={big} onClose={() => setBig(false)} title={t('heading', { company: network.me.name })} closeLabel={t('action.close', { ns: 'common' })} size="large">
          {big && (
            <div className="u-text">
              <SupplyNetworkGraph
                {...props}
                size="large"
                selectedId={bigSelected}
                onSelect={selectInBig}
                onDeselect={() => setBigSelected(null)}
                detail={bigSelected ? (
                  <NetworkDetail
                    node={network.nodes.find((n) => n.id === bigSelected) ?? null}
                    onLeave={() => setBig(false)}
                  />
                ) : undefined}
              />
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}

function Legend() {
  const { t } = useTranslation(['network', 'connection']);
  return (
    <ul className={styles.legend} aria-label={t('legend')}>
      {NETWORK_STATUS.map((s) => (
        <li key={s} className={styles.legendItem}>
          <svg width="24" height="8" aria-hidden="true">
            <line x1="0" y1="4" x2="24" y2="4" stroke={EDGE_STYLE[s].stroke} strokeWidth={EDGE_STYLE[s].width} strokeDasharray={EDGE_STYLE[s].dashes?.join(" ")} />
          </svg>
          {t(`connection:status.supply.${s}`)}
        </li>
      ))}
      <li className={styles.legendItem}>
        <span className={styles.maskSample} aria-hidden="true">***</span>
        {t('legendPrivate')}
      </li>
    </ul>
  );
}
