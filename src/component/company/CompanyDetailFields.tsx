'use client';

import { useTranslations } from 'next-intl';

import { useCountryOptions } from '@/shared/hooks/useCountryOptions';
import { Combobox } from '@/shared/ui/Combobox';
import { DateField } from '@/shared/ui/DateInput';
import { TextField } from '@/shared/ui/TextField';

import { COMPANY_MAX, COUNTRY_CODES, formatBusinessNumber } from '@/constants/company';
import type { CompanyDetailInput } from '@/schema/company';
import { BusinessNumberCheck, type useBusinessNumberCheck } from './BusinessNumberCheck';
import { ForeignNumberField } from './ForeignNumberField';

type CompanyDetailFieldsProps = {
  country: string;
  field: (key: keyof CompanyDetailInput) => {
    name: string;
    value: string;
    onChange: (e: { target: { value: string } }) => void;
    onBlur: () => void;
    error?: string;
    requiredLabel: string;
  };
  business: ReturnType<typeof useBusinessNumberCheck>;
  onCountry: (country: string) => void;
};

export function CompanyDetailFields({ country, field, business, onCountry }: CompanyDetailFieldsProps) {
  const t = useTranslations('company');
  const korean = country === 'KR';
  const countryOptions = useCountryOptions(COUNTRY_CODES);

  return (
    <div className="u-grid-2">
      <TextField
        label={t('registration.field.name')}
        autoComplete="organization"
        maxLength={COMPANY_MAX.name}
        required
        {...field('name')}
      />
      <Combobox
        label={t('registration.field.country')}
        options={countryOptions}
        placeholder={t('registration.field.countryPlaceholder')}
        noResultLabel={t('registration.field.countryNoResult')}
        {...field('country')}
        onChange={onCountry}
      />
      {korean ? (
        <>
          <TextField
            label={t('registration.field.representativeName')}
            autoComplete="name"
            maxLength={COMPANY_MAX.representativeName}
            {...field('representativeName')}
          />
          <DateField label={t('registration.field.openingDate')} {...field('openingDate')} />
          <BusinessNumberCheck state={business}>
            <TextField
              label={t('registration.field.businessNumber')}
              inputMode="numeric"
              placeholder={t('registration.field.businessNumberPlaceholder')}
              {...field('businessNumber')}
              onChange={(e) =>
                field('businessNumber').onChange({ target: { value: formatBusinessNumber(e.target.value) } })
              }
              error={business.fieldError(field('businessNumber').error)}
            />
          </BusinessNumberCheck>
        </>
      ) : (
        <ForeignNumberField country={country} field={field('businessNumber')} />
      )}
      <div className="u-span-all">
        <TextField
          label={t('registration.field.address')}
          autoComplete="street-address"
          maxLength={COMPANY_MAX.address}
          {...field('address')}
        />
      </div>
    </div>
  );
}
