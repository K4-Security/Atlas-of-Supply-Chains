'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';

import { holdComposingEnter } from '@/shared/lib/ime';

import { Button } from '../Button';
import { FilterPanel, FilterToggle, useFilterPanelId, type FiltersState } from '../FilterPanel';
import { SearchInput } from '../SearchInput';
import styles from './ListSearch.module.css';

type ListSearchProps<T> = {
  label: string;
  value: string;
  onSearch: (q: string) => void;
  filters: FiltersState<T>;
  placeholder?: string;
};

/** Searches on Enter or the button, never while typing. */
export function ListSearch<T>({ label, value, onSearch, filters, placeholder }: ListSearchProps<T>) {
  const t = useTranslations('common');
  const panelId = useFilterPanelId();
  const [term, setTerm] = useState(value);
  const [synced, setSynced] = useState(value);
  if (synced !== value) {
    setSynced(value);
    setTerm(value);
  }

  return (
    <div className={styles.wrap}>
      <form
        className={styles.bar}
        role="search"
        aria-label={t('table.searchLabel', { caption: label })}
        onSubmit={(e) => {
          e.preventDefault();
          if (term.trim() !== value) onSearch(term.trim());
        }}
      >
        <SearchInput
          className={styles.input}
          aria-label={t('table.searchLabel', { caption: label })}
          placeholder={placeholder ?? t('table.searchPlaceholder')}
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          onKeyDown={holdComposingEnter}
        />
        <Button type="submit">{t('table.searchSubmit')}</Button>
        <FilterToggle filters={filters} panelId={panelId} showLabel />
      </form>
      <FilterPanel filters={filters} id={panelId} />
    </div>
  );
}
