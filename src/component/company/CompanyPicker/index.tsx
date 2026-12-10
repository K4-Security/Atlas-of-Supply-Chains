'use client';

import { useTranslation } from 'react-i18next';

import { Combobox } from '@/shared/ui/Combobox';
import { FilterPanel, FilterToggle, useFilterPanelId, type FiltersState } from '@/shared/ui/FilterPanel';
import { CompanyName } from '@/component/company/CompanyName';
import type { IdentifierStatus, IdentityValidity } from '@/constants/identifier';
import styles from './CompanyPicker.module.css';

export type PickerCompany = {
  id: string;
  name: string;
  detail?: string;
  keywords?: string;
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
};

export function CompanyPicker<T>({ label, companies, value, onChange, onBlur, hint, error, required, disabled, filters, placeholder }: CompanyPickerProps<T>) {
  const { t } = useTranslation('common');
  const panelId = useFilterPanelId();
  const companiesById = new Map(companies.map((company) => [company.id, company]));
  const combobox = (
    <Combobox
      label={label}
      options={companies.map((c) => ({ value: c.id, label: c.name, description: c.detail, keywords: c.keywords, flag: c.flag }))}
      renderOptionLabel={(option) => {
        const company = companiesById.get(option.value);
        return company?.identifierStatus
          ? <CompanyName name={company.name} identifierStatus={company.identifierStatus} validity={company.validity ?? null} />
          : option.label;
      }}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      placeholder={placeholder ?? t('picker.placeholder')}
      noResultLabel={t('picker.noResult')}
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
