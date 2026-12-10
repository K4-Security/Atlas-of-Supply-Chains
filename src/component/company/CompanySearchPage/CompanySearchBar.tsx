'use client';

import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/shared/ui/Button';
import { Select } from '@/shared/ui/Select';
import { TextField } from '@/shared/ui/TextField';

import type { CompanySearchParams } from '@/api/company';
import { SEARCH_FIELDS, type SearchField } from '@/constants/company';
import styles from './CompanySearchPage.module.css';

type CompanySearchBarProps = {
  applied: CompanySearchParams;
  onChange: (next: CompanySearchParams) => void;
  filter: ReactNode;
};

export function CompanySearchBar({ applied, onChange, filter }: CompanySearchBarProps) {
  const { t } = useTranslation(['company', 'common']);
  const [term, setTerm] = useState(applied.q);
  const [field, setField] = useState<SearchField>(applied.field);
  const unchanged = term.trim() === applied.q && field === applied.field;

  return (
    <form
      className={styles.bar}
      role="search"
      aria-label={t('search.searchTitle')}
      onSubmit={(e) => {
        e.preventDefault();
        onChange({ ...applied, q: term.trim(), field });
      }}
    >
      <div className={styles.field}>
        <Select
          label={t('search.fieldLabel')}
          value={field}
          onChange={(e) => setField(e.target.value as SearchField)}
          options={SEARCH_FIELDS.map((f) => ({ value: f, label: t(`search.field.${f}`) }))}
        />
      </div>
      <div className={styles.term}>
        <TextField label={t('search.termLabel')} type="search" placeholder={t('search.placeholder')} value={term} onChange={(e) => setTerm(e.target.value)} />
      </div>
      <Button type="submit" className={styles.submit} disabled={unchanged}>
        {t('search.submit')}
      </Button>
      <div className={styles.filter}>{filter}</div>
    </form>
  );
}
