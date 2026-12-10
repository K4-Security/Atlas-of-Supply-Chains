import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { CompanyName } from '@/component/company/CompanyName';
import { StateView } from '@/shared/ui/StateView';
import { Button } from '@/shared/ui/Button';
import fieldStyles from '@/shared/ui/FormField/FormField.module.css';

import { NETWORK_COLUMNS, NETWORK_STATUS } from '@/constants/network';
import type { NetworkNode } from '@/schema/network';
import styles from './SupplyNetworkGraph.module.css';

const MOBILE_PREVIEW = 5;

const columnKey = (n: NetworkNode): (typeof NETWORK_COLUMNS)[number] =>
  `${({ DOWN: 'supplier', UP: 'customer' } as const)[n.side]}Tier${n.tier}`;

export function NetworkList({ nodes, selectedId = null, onSelect }: { nodes: NetworkNode[]; selectedId?: string | null; onSelect?: (id: string) => void }) {
  const { t } = useTranslation(['network', 'connection', 'common']);
  const [term, setTerm] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const q = term.trim().toLocaleLowerCase();
  const matched = q ? nodes.filter((n) => n.name.toLocaleLowerCase().includes(q) || n.did?.toLocaleLowerCase().includes(q)) : nodes;
  return (
    <div className="u-stack">
      <input
        type="search"
        className={fieldStyles.control}
        aria-label={t('mobile.search')}
        placeholder={t('mobile.search')}
        value={term}
        onChange={(e) => setTerm(e.target.value)}
      />
      {matched.length === 0 && <StateView title={t('table.noMatch', { ns: 'common' })} />}
      {NETWORK_COLUMNS.map((col) => {
        const list = matched.filter((n) => columnKey(n) === col);
        if (list.length === 0) return null;
        return (
          <section key={col} className="u-stack-sm" aria-label={t(`column.${col}`)}>
            <h3 className="u-small">
              {t(`column.${col}`)} <span className="u-muted">· {t('cluster.count', { count: list.length })}</span>
            </h3>
            {NETWORK_STATUS.map((status) => {
              const group = list.filter((n) => n.status === status);
              if (group.length === 0) return null;
              const key = `${col}:${status}`;
              const open = expanded.has(key) || Boolean(q);
              const shown = open ? group : group.slice(0, MOBILE_PREVIEW);
              return (
                <div key={status} className={styles.mobileGroup}>
                  <span className="u-small u-muted">
                    {t(`connection:status.supply.${status}`)} · {t('cluster.count', { count: group.length })}
                  </span>
                  <ul className="u-stack-xs u-plain-list">
                    {shown.map((n) => (
                      <li key={n.id}>
                        <button
                          type="button"
                          className={styles.listItem}
                          aria-pressed={n.id === selectedId}
                          disabled={!onSelect}
                          onClick={() => onSelect?.(n.id)}
                        >
                          {n.masked ? <span>{n.name}</span> : <CompanyName name={n.name} identifierStatus={n.identifierStatus} validity={n.validity} />}
                          <span className="u-small u-muted">{n.did}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  {group.length > MOBILE_PREVIEW && !q && (
                    <Button
                      variant="link"
                      className="u-self-start"
                      onClick={() =>
                        setExpanded((prev) => {
                          const next = new Set(prev);
                          if (next.has(key)) next.delete(key);
                          else next.add(key);
                          return next;
                        })
                      }
                    >
                      {open ? t('mobile.less') : t('mobile.more', { count: group.length - MOBILE_PREVIEW })}
                    </Button>
                  )}
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
