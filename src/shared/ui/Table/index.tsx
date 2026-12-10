'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { useBreakpoint } from '@/shared/hooks/useBreakpoint';

import { Button } from '../Button';
import fieldStyles from '../FormField/FormField.module.css';
import { StateView } from '../StateView';
import styles from './Table.module.css';
import { TableRows } from './TableRows';

import type { TableColumn } from './types';

export type { TableColumn } from './types';

type ServerPagination = {
  total: number;
  page: number;
  pageSize: number;
  onPage: (page: number) => void;
  search?: string;
  onSearch?: (q: string) => void;
};

type TableProps<T> = {
  caption: string;
  columns: TableColumn<T>[];
  rows: T[];
  getRowKey: (row: T) => string;
  empty?: ReactNode;
  onClear?: (() => void) | null;
  highlightKey?: string | null;
  toolbar?: ReactNode;
  panel?: ReactNode;
  selectedKey?: string | null;
  numbered?: boolean;
  /** Replaces the default "<count> total" text above the table. */
  countLabel?: (total: number) => ReactNode;
} & (
  | { server: ServerPagination; searchText?: never; pageSize?: never }
  | { server?: undefined; searchText?: (row: T) => string; pageSize?: number }
);

const SEARCH_DELAY = 300;

/** Renders rows and caller-defined columns, with optional client- or server-managed paging. */
export function Table<T>({ caption, columns, rows, getRowKey, empty, onClear, highlightKey, searchText, pageSize, toolbar, panel, selectedKey, server, countLabel, numbered = Boolean(server || pageSize) }: TableProps<T>) {
  const { t } = useTranslation('common');
  const bp = useBreakpoint();
  const highlightRef = useRef<HTMLElement | null>(null);
  const [term, setTerm] = useState(server?.search ?? '');
  const [composing, setComposing] = useState(false);
  const [page, setPage] = useState(0);
  const onSearch = server?.onSearch;
  const serverSearch = server?.search ?? '';
  const [syncedSearch, setSyncedSearch] = useState(serverSearch);
  if (server && syncedSearch !== serverSearch) {
    setSyncedSearch(serverSearch);
    setTerm(serverSearch);
  }
  useEffect(() => {
    if (!onSearch || composing || term.trim() === serverSearch) return;
    const id = setTimeout(() => onSearch(term.trim()), SEARCH_DELAY);
    return () => clearTimeout(id);
  }, [term, serverSearch, onSearch, composing]);

  const filtered = useMemo(() => {
    const q = term.trim().toLocaleLowerCase();
    return q && searchText && !server ? rows.filter((r) => searchText(r).toLocaleLowerCase().includes(q)) : rows;
  }, [rows, term, searchText, server]);
  const pageCount = server ? Math.max(1, Math.ceil(server.total / server.pageSize)) : pageSize ? Math.max(1, Math.ceil(filtered.length / pageSize)) : 1;
  const highlightIndex = highlightKey ? filtered.findIndex((r) => getRowKey(r) === highlightKey) : -1;
  const [shownHighlight, setShownHighlight] = useState<string | null>(null);
  if (!server && pageSize && highlightIndex >= 0 && shownHighlight !== highlightKey) {
    setShownHighlight(highlightKey ?? null);
    setPage(Math.floor(highlightIndex / pageSize));
  }
  const current = server ? server.page : Math.min(page, pageCount - 1);
  const firstNumber = current * (server?.pageSize ?? pageSize ?? 0) + 1;
  const goTo = (next: number) => (server ? server.onPage(next) : setPage(next));
  const visible = !server && pageSize ? filtered.slice(current * pageSize, (current + 1) * pageSize) : filtered;
  const hasHighlight = Boolean(highlightKey && visible.some((r) => getRowKey(r) === highlightKey));

  useEffect(() => {
    if (hasHighlight) highlightRef.current?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [hasHighlight, highlightKey, bp]);
  const rowProps = (row: T) => {
    const key = getRowKey(row);
    return {
      ...(key === highlightKey && { ref: (el: HTMLElement | null) => { highlightRef.current = el; }, 'data-highlight': true, 'aria-current': true as const }),
      ...(key === selectedKey && { 'data-selected': true }),
    };
  };

  const total = server ? server.total : filtered.length;
  const head = (searchText || server || toolbar) && (
    <>
    <div className={styles.toolbar}>
      <span className={styles.count} aria-live="polite">
        {countLabel ? countLabel(total) : <Trans i18nKey="table.countRich" ns="common" values={{ count: total }} components={{ b: <strong className={styles.countNum} /> }} />}
      </span>
      <div className={styles.searchGroup}>
      {(searchText || server?.onSearch) && (
        <input
          type="search"
          className={`${styles.search} ${fieldStyles.control}`}
          aria-label={t('table.searchLabel', { caption })}
          placeholder={t('table.searchPlaceholder')}
          value={term}
          onCompositionStart={() => setComposing(true)}
          onCompositionEnd={() => setComposing(false)}
          onChange={(e) => {
            setTerm(e.target.value);
            if (!server) setPage(0);
          }}
        />
      )}
      {toolbar}
      </div>
    </div>
    {panel}
    </>
  );
  const pager = (pageSize || server) && pageCount > 1 && (
    <nav className={styles.pager} aria-label={t('table.pager', { caption })}>
      <button type="button" disabled={current === 0} onClick={() => goTo(current - 1)} aria-label={t('table.prev')}>
        ‹
      </button>
      {Array.from({ length: pageCount }, (_, i) => i)
        .filter((i) => i === 0 || i === pageCount - 1 || Math.abs(i - current) <= 2)
        .map((i, idx, list) => (
          <span key={i} className="u-inline">
            {idx > 0 && list[idx - 1] !== i - 1 && <span aria-hidden="true">…</span>}
            <button type="button" aria-current={i === current ? 'page' : undefined} onClick={() => goTo(i)}>
              {i + 1}
            </button>
          </span>
        ))}
      <button type="button" disabled={current >= pageCount - 1} onClick={() => goTo(current + 1)} aria-label={t('table.next')}>
        ›
      </button>
    </nav>
  );

  if (rows.length === 0 && empty && !term && !server) {
    return typeof empty === 'string' ? <StateView title={empty} /> : empty;
  }

  const body =
    filtered.length === 0 ? (
      server && total > 0 ? (
        <StateView
          title={t('table.pageEmpty')}
          actions={
            <Button variant="secondary" onClick={() => goTo(0)}>
              {t('table.firstPage')}
            </Button>
          }
        />
      ) : onClear || term || !empty ? (
        <StateView
          title={t('table.noMatch')}
          description={t('table.noMatchHint')}
          actions={
            onClear && (
              <Button variant="secondary" onClick={onClear}>
                {t('action.clearConditions')}
              </Button>
            )
          }
        />
      ) : typeof empty === 'string' ? (
        <StateView title={empty} />
      ) : (
        empty
      )
    ) : (
      <TableRows
        mobile={bp === 'mobile'}
        caption={caption}
        columns={columns}
        visible={visible}
        getRowKey={getRowKey}
        rowProps={rowProps}
        numbered={numbered}
        numberLabel={t('table.number')}
        firstNumber={firstNumber}
      />
    );

  return (
    <div>
      {head}
      {body}
      {pager}
    </div>
  );
}
