'use client';

import { useTranslations } from 'next-intl';

import { Combobox, type ComboboxSearch } from '@/shared/ui/Combobox';
import type { SelectOption } from '@/shared/ui/Select';
import { FilterPanel, FilterToggle, useFilterPanelId, type FiltersState } from '@/shared/ui/FilterPanel';
import { CompanyName } from '@/component/company/CompanyName';
import type { IdentifierStatus, IdentityValidity } from '@/constants/identifier';
import styles from './CompanyPicker.module.css';

export type PickerCompany = {
  id: string;
  name: string;
  detail?: string;
  flag?: string;
  identifierStatus?: IdentifierStatus;
  validity?: IdentityValidity | null;
};

type CompanyPickerProps<T> = {
  label: string;
  companies: PickerCompany[];
  value: string;
  onChange: (id: string) => void;
  onBlur?: () => void;
  hint?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  filters?: FiltersState<T>;
  placeholder?: string;
  /** Server search state. `selected` stays shown while it is not among `companies`. */
  search: Omit<ComboboxSearch, 'pendingLabel' | 'selected'> & { selected: PickerCompany | null };
};

const toOption = (c: PickerCompany): SelectOption => ({
  value: c.id,
  label: c.name,
  description: c.detail,
  flag: c.flag,
});

export function CompanyPicker<T>({
  label,
  companies,
  value,
  onChange,
  onBlur,
  hint,
  error,
  required,
  disabled,
  filters,
  placeholder,
  search,
}: CompanyPickerProps<T>) {
  const t = useTranslations('common');
  const panelId = useFilterPanelId();
  const companiesById = new Map(companies.map((company) => [company.id, company]));
  const combobox = (
    <Combobox
      label={label}
      options={companies.map(toOption)}
      renderOptionLabel={(option) => {
        const company = companiesById.get(option.value);
        return company?.identifierStatus ? (
          <CompanyName
            name={company.name}
            identifierStatus={company.identifierStatus}
            validity={company.validity ?? null}
          />
        ) : (
          option.label
        );
      }}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      placeholder={placeholder ?? t('picker.placeholder')}
      noResultLabel={t('picker.noResult')}
      search={{
        ...search,
        selected: search.selected && toOption(search.selected),
        pendingLabel: t('picker.searching'),
      }}
      hint={hint}
      error={error}
      required={required}
      requiredLabel={t('validation.requiredMark')}
      disabled={disabled}
    />
  );
  if (!filters) return combobox;
  return (
    <div className={styles.wrap}>
      <div className={styles.bar}>
        {combobox}
        <div className={styles.toggle}>
          <FilterToggle filters={filters} panelId={panelId} showLabel />
        </div>
      </div>
      <FilterPanel filters={filters} id={panelId} />
    </div>
  );
}
