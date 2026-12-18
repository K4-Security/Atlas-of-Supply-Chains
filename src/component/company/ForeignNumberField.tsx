'use client';

import { useTranslations } from 'next-intl';

import { TextField } from '@/shared/ui/TextField';

import { businessNumberRule } from '@/lib/company/businessNumber';
import { COMPANY_MAX } from '@/constants/company';
import { useVatNumberCheck, VatNumberCheck } from './VatNumberCheck';

type Field = {
  name: string;
  value: string;
  onChange: (e: { target: { value: string } }) => void;
  onBlur: () => void;
  error?: string;
  requiredLabel: string;
};

/** Number field for countries other than Korea: EU countries take a VAT number with [Verify] (VIES), others show their format */
export function ForeignNumberField({
  country,
  field,
  required,
}: {
  country: string;
  field: Field;
  required?: boolean;
}) {
  const t = useTranslations('company');
  const rule = businessNumberRule(country);
  const vat = rule?.source === 'VIES';
  const vatCheck = useVatNumberCheck(country, field.value);
  const input = (
    <TextField
      label={t(vat ? 'registration.field.vatNumber' : 'registration.field.businessNumber')}
      required={required}
      placeholder={rule?.example}
      spellCheck={false}
      maxLength={COMPANY_MAX.businessNumber}
      {...field}
      error={vat ? vatCheck.fieldError(field.error) : field.error}
    />
  );
  return vat ? <VatNumberCheck state={vatCheck}>{input}</VatNumberCheck> : input;
}
