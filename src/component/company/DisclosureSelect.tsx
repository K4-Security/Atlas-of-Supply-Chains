'use client';

import { useTranslations } from 'next-intl';

import { Select } from '@/shared/ui/Select';

import { DISCLOSURE, type Disclosure } from '@/constants/connection';

type DisclosureSelectProps = {
  value: Disclosure | null;
  onChange: (value: Disclosure) => void;
  hint: string;
  disabled?: boolean;
};

export function DisclosureSelect({ value, onChange, hint, disabled }: DisclosureSelectProps) {
  const t = useTranslations('connection');
  const tCommon = useTranslations('common');
  return (
    <Select
      label={t('disclosure.label')}
      required
      requiredLabel={tCommon('validation.requiredMark')}
      placeholder={t('disclosure.placeholder')}
      options={DISCLOSURE.map((v) => ({ value: v, label: t(`disclosure.option.${v}`) }))}
      hint={hint}
      value={value ?? ''}
      disabled={disabled}
      onChange={(e) => e.target.value && onChange(e.target.value as Disclosure)}
    />
  );
}
