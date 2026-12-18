import { type FormEvent } from 'react';
import { useTranslations } from 'next-intl';

import { useUpdateMyCompanyMutation } from '@/query/company';
import { useForm } from '@/shared/hooks/useForm';
import { useCountryOptions } from '@/shared/hooks/useCountryOptions';
import { Button } from '@/shared/ui/Button';
import { Combobox } from '@/shared/ui/Combobox';
import { blocksSubmit } from '@/shared/lib/errorCause';
import { ErrorAlert } from '@/shared/ui/ErrorAlert';
import { DateField } from '@/shared/ui/DateInput';
import { TextField } from '@/shared/ui/TextField';
import { useToastStore } from '@/shared/ui/Toast';

import { BUSINESS_CHECK_REQUIRED, COMPANY_MAX, COUNTRY_CODES, formatBusinessNumber } from '@/constants/company';
import { companyInfoInputSchema, companyInfoNoNumberSchema, toDateInput, type MyCompany } from '@/schema/company';
import { AddressFields } from '../AddressFields';
import { BusinessNumberCheck, useBusinessNumberCheck } from '../BusinessNumberCheck';
import { ForeignNumberField } from '../ForeignNumberField';

export function EditForm({ company, onClose }: { company: MyCompany; onClose: () => void }) {
  const t = useTranslations('company');
  const tCommon = useTranslations('common');
  const update = useUpdateMyCompanyMutation();
  const showToast = useToastStore((s) => s.show);
  const form = useForm(
    company.businessNumber ? companyInfoInputSchema : companyInfoNoNumberSchema,
    () => ({
      name: company.name,
      businessNumber:
        company.country === 'KR' ? formatBusinessNumber(company.businessNumber ?? '') : (company.businessNumber ?? ''),
      country: company.country ?? '',
      representativeName: company.representativeName ?? '',
      openingDate: toDateInput(company.openingDate),
      address: company.address ?? '',
      addressDetail: company.addressDetail ?? '',
    }),
    { onEdit: () => update.error && update.reset(), touchOnBlur: ['businessNumber'] },
  );
  const korean = form.values.country === 'KR';
  const saved =
    company.businessCheck?.result === 'VERIFIED'
      ? {
          businessNumber: company.businessNumber ?? '',
          representativeName: company.representativeName ?? '',
          openingDate: toDateInput(company.openingDate),
        }
      : null;
  const business = useBusinessNumberCheck(form.values, saved);
  const businessOk = !korean || !BUSINESS_CHECK_REQUIRED || business.verified;
  const countryOptions = useCountryOptions(COUNTRY_CODES);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.data || !businessOk || update.isPending || blocksSubmit(update.error)) return;
    update.mutate(form.data, {
      onSuccess: () => {
        showToast(t('info.saved'));
        onClose();
      },
    });
  };

  return (
    <form className="u-stack" onSubmit={submit} noValidate>
      <fieldset className="u-fieldset u-stack" disabled={update.isPending} aria-busy={update.isPending || undefined}>
        <div className="u-grid-2">
          <TextField
            label={t('registration.field.name')}
            required
            maxLength={COMPANY_MAX.name}
            {...form.field('name')}
          />
          <Combobox
            label={t('registration.field.country')}
            options={countryOptions}
            placeholder={t('registration.field.countryPlaceholder')}
            noResultLabel={t('registration.field.countryNoResult')}
            {...form.field('country')}
            onChange={(country) => form.set({ country })}
          />
          {korean ? (
            <>
              <p className="u-span-all u-small u-muted">{t('businessCheck.needFields')}</p>
              <TextField
                label={t('registration.field.representativeName')}
                required={BUSINESS_CHECK_REQUIRED}
                autoComplete="name"
                maxLength={COMPANY_MAX.representativeName}
                {...form.field('representativeName')}
              />
              <DateField
                label={t('registration.field.openingDate')}
                required={BUSINESS_CHECK_REQUIRED}
                hint={t('registration.field.openingDateHint')}
                {...form.field('openingDate')}
              />
              <BusinessNumberCheck state={business}>
                <TextField
                  label={t('registration.field.businessNumber')}
                  required={Boolean(company.businessNumber)}
                  inputMode="numeric"
                  placeholder={t('registration.field.businessNumberPlaceholder')}
                  {...form.field('businessNumber')}
                  onChange={(e) => form.set({ businessNumber: formatBusinessNumber(e.target.value) })}
                  error={business.fieldError(form.error('businessNumber'))}
                />
              </BusinessNumberCheck>
            </>
          ) : (
            <ForeignNumberField
              country={form.values.country}
              field={form.field('businessNumber')}
              required={Boolean(company.businessNumber)}
            />
          )}
          <AddressFields
            country={form.values.country}
            address={form.field('address')}
            addressDetail={form.field('addressDetail')}
            onAddress={(address) => form.set({ address })}
          />
        </div>
        <ErrorAlert error={update.error} ns="company" />
        <div className="u-actions">
          <Button variant="tertiary" onClick={onClose} disabled={update.isPending}>
            {tCommon('action.cancel')}
          </Button>
          <Button
            type="submit"
            disabled={update.isPending || blocksSubmit(update.error)}
            disabledReason={
              !form.isValid ? tCommon('action.checkFields') : !businessOk ? t('info.businessCheckRequired') : null
            }
          >
            {update.isPending ? tCommon('state.submitting') : t('info.save')}
          </Button>
        </div>
      </fieldset>
    </form>
  );
}
