'use client';

import { useTranslations } from 'next-intl';

import { FilterChip } from '@/shared/ui/FilterChip';

export function CompanyFilterChip({ name, onClear }: { name: string; onClear: () => void }) {
  const t = useTranslations('common');
  return (
    <FilterChip className="u-self-start" removeLabel={t('filter.company', { company: name })} onRemove={onClear}>
      {name}
    </FilterChip>
  );
}
