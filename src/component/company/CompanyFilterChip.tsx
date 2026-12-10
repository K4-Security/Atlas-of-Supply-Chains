'use client';

import { useTranslation } from 'react-i18next';

import styles from '@/shared/ui/FilterPanel/FilterPanel.module.css';

export function CompanyFilterChip({ name, onClear }: { name: string; onClear: () => void }) {
  const { t } = useTranslation('common');
  return (
    <button type="button" className={`${styles.chip} u-self-start`} aria-label={t('filter.company', { company: name })} onClick={onClear}>
      {name} <span aria-hidden="true">×</span>
    </button>
  );
}
