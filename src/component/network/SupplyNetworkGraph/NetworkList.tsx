import { useState } from 'react';
import { useTranslations } from 'next-intl';

import { CompanyName } from '@/component/company/CompanyName';
import { StateView } from '@/shared/ui/StateView';
import { Button } from '@/shared/ui/Button';
import { ErrorState } from '@/shared/ui/ErrorState';
import { SearchInput } from '@/shared/ui/SearchInput';

import { DIRECTION_SIDE, NETWORK_COLUMNS, NETWORK_STATUS, type NetworkDirection } from '@/constants/network';
import { useSupplyNetworkSearchQuery } from '@/query/network';
import { holdComposingEnter } from '@/shared/lib/ime';
import type { NetworkNode } from '@/schema/network';
import styles from './SupplyNetworkGraph.module.css';

const MOBILE_PREVIEW = 5;

const columnKey = (n: NetworkNode): (typeof NETWORK_COLUMNS)[number] =>
  `${({ DOWN: 'supplier', UP: 'customer' } as const)[n.side]}Tier${n.tier}`;

type NetworkListProps = {
  nodes: NetworkNode[];
  direction: NetworkDirection;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
};

export function NetworkList({ nodes, direction, selectedId = null, onSelect }: NetworkListProps) {
  const t = useTranslations('network');
  const tConnection = useTranslations('connection');
  const tCommon = useTranslations('common');
  const [term, setTerm] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [q, setQ] = useState('');
  const search = useSupplyNetworkSearchQuery({ q, side: DIRECTION_SIDE[direction] }, Boolean(q));
  const matchedIds = new Set(search.data?.matchedIds);
  // Parents come along for the map's lines; the list shows the matches only.
  const matched = !q ? nodes : (search.data?.nodes.filter((n) => matchedIds.has(n.id)) ?? []);
  return (
    <div className="u-stack">
      <form
        role="search"
        className={styles.listSearch}
        onSubmit={(e) => {
          e.preventDefault();
          setQ(term.trim());
        }}
      >
        <SearchInput
          aria-label={t('mobile.search')}
          placeholder={t('mobile.search')}
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          onKeyDown={holdComposingEnter}
        />
        <Button type="submit">{tCommon('table.searchSubmit')}</Button>
      </form>
      {q && search.isPending && (
        <p role="status" className="u-small u-muted">
          {tCommon('picker.searching')}
        </p>
      )}
      {q && search.isError && !search.data && (
        <ErrorState error={search.error} ns="network" onRetry={() => void search.refetch()} />
      )}
      {matched.length === 0 && (!q || search.data) && <StateView title={tCommon('table.noMatch')} />}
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
                    {tConnection(`status.supply.${status}`)} · {t('cluster.count', { count: group.length })}
                  </span>
                  <ul className="u-stack-xs u-plain-list">
                    {shown.map((n) => (
                      <li key={n.id}>
                        <Button
                          variant="unstyled"
                          type="button"
                          className={styles.listItem}
                          aria-pressed={n.id === selectedId}
                          disabled={!onSelect}
                          onClick={() => onSelect?.(n.id)}
                        >
                          {n.masked ? (
                            <span>{n.name}</span>
                          ) : (
                            <CompanyName name={n.name} identifierStatus={n.identifierStatus} validity={n.validity} />
                          )}
                          <span className="u-small u-muted">{n.did}</span>
                        </Button>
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
