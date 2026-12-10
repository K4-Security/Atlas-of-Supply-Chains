'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FilterPanel, FilterToggle, useFilterPanelId, type FiltersState } from '../FilterPanel';
import fieldStyles from '../FormField/FormField.module.css';
import styles from './ListSearch.module.css';

const SEARCH_DELAY = 300;

type ListSearchProps<T> = {
  label: string;
  value: string;
  onSearch: (q: string) => void;
  filters: FiltersState<T>;
  placeholder?: string;
};

export function ListSearch<T>({ label, value, onSearch, filters, placeholder }: ListSearchProps<T>) {
  const { t } = useTranslation('common');
  const panelId = useFilterPanelId();
  const [term, setTerm] = useState(value);
  const [composing, setComposing] = useState(false);
  const [synced, setSynced] = useState(value);
  if (synced !== value) {
    setSynced(value);
    setTerm(value);
  }
  useEffect(() => {
    if (composing || term.trim() === value) return;
    const id = setTimeout(() => onSearch(term.trim()), SEARCH_DELAY);
    return () => clearTimeout(id);
  }, [term, value, onSearch, composing]);

  return (
    <div className={styles.wrap}>
      <div className={styles.bar} role="search" aria-label={t('table.searchLabel', { caption: label })}>
        <input
          type="search"
          className={`${fieldStyles.control} ${styles.input}`}
          aria-label={t('table.searchLabel', { caption: label })}
          placeholder={placeholder ?? t('table.searchPlaceholder')}
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          onCompositionStart={() => setComposing(true)}
          onCompositionEnd={() => setComposing(false)}
        />
        <FilterToggle filters={filters} panelId={panelId} showLabel />
      </div>
      <FilterPanel filters={filters} id={panelId} />
    </div>
  );
}
