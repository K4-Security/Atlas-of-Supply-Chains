'use client';

import { useId, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';

import { FILTER_PERIODS } from '@/shared/lib/inPeriod';

import { Button } from '../Button';
import { FilterButton } from '../Button/FilterButton';
import { Checkbox } from '../Checkbox';
import { Combobox } from '../Combobox';
import { DateInput } from '../DateInput';
import { FilterChip } from '../FilterChip';
import { Flag } from '../Flag';
import fieldStyles from '../FormField/FormField.module.css';
import styles from './FilterPanel.module.css';
import type { FilterGroup, FiltersState } from './useFilters';

const CUSTOM_MARK = '~';

export function FilterToggle<T>({
  filters,
  panelId,
  showLabel = false,
  disabled = false,
}: {
  filters: FiltersState<T>;
  panelId: string;
  showLabel?: boolean;
  disabled?: boolean;
}) {
  return (
    <FilterButton
      showLabel={showLabel}
      disabled={disabled}
      count={filters.count}
      aria-expanded={filters.open}
      aria-controls={panelId}
      onClick={() => filters.setOpen((o) => !o)}
    />
  );
}

export function FilterPanel<T>({ filters, id }: { filters: FiltersState<T>; id: string }) {
  const t = useTranslations('common');
  const { groups, values, setValues, count, reset } = filters;
  const multi = groups.filter((g) => !g.kind || g.kind === 'multi');
  const search = groups.filter((g) => g.kind === 'search');
  const single = groups.filter((g) => g.kind === 'single');
  if (!filters.open) return null;
  const toggle = (key: string, value: string) =>
    setValues((prev) => {
      const list = prev[key] ?? [];
      return { ...prev, [key]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value] };
    });
  return (
    <div id={id} className={styles.panel}>
      {multi.map((g) => (
        <div key={g.key} role="group" aria-labelledby={`${id}-${g.key}`} className={styles.row}>
          <span id={`${id}-${g.key}`} className={styles.legend}>
            {g.label}
          </span>
          <div className="u-cluster">
            {g.options.map((o) => (
              <Checkbox
                key={o.value}
                label={o.label}
                checked={(values[g.key] ?? []).includes(o.value)}
                onChange={() => toggle(g.key, o.value)}
              />
            ))}
          </div>
        </div>
      ))}
      {search.map((g) => {
        const chosen = values[g.key] ?? [];
        return (
          <div key={g.key} role="group" aria-labelledby={`${id}-${g.key}`} className={styles.row}>
            <span id={`${id}-${g.key}`} className={styles.legend}>
              {g.label}
            </span>
            <div className={styles.search}>
              <Combobox
                label={g.label}
                hideLabel
                options={g.options.filter((o) => !chosen.includes(o.value))}
                value=""
                onChange={(value) => value && toggle(g.key, value)}
                placeholder={t('filter.searchPlaceholder', { label: g.label })}
                noResultLabel={t('picker.noResult')}
              />
              {chosen.map((value) => {
                const option = g.options.find((o) => o.value === value);
                const label = option?.label ?? value;
                return (
                  <FilterChip
                    key={value}
                    removeLabel={t('filter.remove', { label })}
                    onRemove={() => toggle(g.key, value)}
                  >
                    <Flag code={option?.flag} /> {label}
                  </FilterChip>
                );
              })}
            </div>
          </div>
        );
      })}
      {single.map((g) => (
        <div key={g.key} className={styles.row}>
          <label htmlFor={`${id}-${g.key}`} className={styles.legend}>
            {g.label}
          </label>
          <select
            id={`${id}-${g.key}`}
            className={`${fieldStyles.control} ${styles.select}`}
            value={values[g.key]?.[0] ?? ''}
            onChange={(e) => setValues((prev) => ({ ...prev, [g.key]: e.target.value ? [e.target.value] : [] }))}
          >
            <option value="">{t('filter.all')}</option>
            {g.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      ))}
      {groups
        .filter((g) => g.kind === 'period')
        .map((g) => (
          <PeriodField
            key={g.key}
            id={`${id}-${g.key}`}
            group={g}
            value={values[g.key]?.[0] ?? ''}
            onChange={(value) => setValues((prev) => ({ ...prev, [g.key]: value ? [value] : [] }))}
          />
        ))}
      {count > 0 && (
        <div className={styles.footer}>
          <Button variant="link" onClick={reset}>
            {t('filter.reset')}
          </Button>
        </div>
      )}
    </div>
  );
}

function PeriodField({
  id,
  group,
  value,
  onChange,
}: {
  id: string;
  group: FilterGroup;
  value: string;
  onChange: (value: string) => void;
}) {
  const t = useTranslations('common');
  const custom = value.includes(CUSTOM_MARK);
  const [draft, setDraft] = useState(value);
  const [synced, setSynced] = useState(value);
  if (synced !== value) {
    setSynced(value);
    setDraft(value);
  }
  const [from = '', to = ''] = draft.split(CUSTOM_MARK);
  const reversed = Boolean(from && to && from > to);
  const change = (nextFrom: string, nextTo: string) => {
    const next = `${nextFrom}${CUSTOM_MARK}${nextTo}`;
    setDraft(next);
    if (!(nextFrom && nextTo && nextFrom > nextTo)) onChange(next);
  };
  return (
    <div className={styles.row}>
      <label htmlFor={id} className={styles.legend}>
        {group.label}
      </label>
      <div className="u-stack-xs">
        <div className="u-cluster">
          <select
            id={id}
            className={`${fieldStyles.control} ${styles.select}`}
            value={custom ? CUSTOM_MARK : value}
            onChange={(e) => onChange(e.target.value)}
          >
            <option value="">{t('filter.all')}</option>
            {group.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
            <option value={CUSTOM_MARK}>{t('filter.period.custom')}</option>
          </select>
          {custom && (
            <>
              <DateInput
                className={styles.select}
                aria-label={t('filter.period.from', { label: group.label })}
                aria-invalid={reversed || undefined}
                value={from}
                onChange={(e) => change(e.target.value, to)}
              />
              <span aria-hidden="true">~</span>
              <DateInput
                className={styles.select}
                aria-label={t('filter.period.to', { label: group.label })}
                aria-invalid={reversed || undefined}
                value={to}
                onChange={(e) => change(from, e.target.value)}
              />
            </>
          )}
        </div>
        {reversed && (
          <span className="u-small u-danger" role="alert">
            {t('filter.period.reversed')}
          </span>
        )}
      </div>
    </div>
  );
}

export function usePeriodGroup(label: string): FilterGroup {
  const t = useTranslations('common');
  return useMemo(
    () => ({
      key: 'period',
      label,
      kind: 'period',
      options: FILTER_PERIODS.map((p) => ({ value: p, label: t(`filter.period.${p}`) })),
    }),
    [label, t],
  );
}

/** Returns a stable ID linking the filter trigger to its panel. */
export const useFilterPanelId = () => useId();

export { useFilters } from './useFilters';
export type { FilterGroup, FilterMatchers, FilterValues, FiltersState } from './useFilters';
