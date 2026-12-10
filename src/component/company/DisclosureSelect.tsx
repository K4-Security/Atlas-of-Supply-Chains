'use client';

import { useTranslation } from 'react-i18next';

import { Select } from '@/shared/ui/Select';

import { DISCLOSURE, type Disclosure } from '@/constants/connection';

type DisclosureSelectProps = { value: Disclosure | null; onChange: (value: Disclosure) => void; hint: string; disabled?: boolean };

export function DisclosureSelect({ value, onChange, hint, disabled }: DisclosureSelectProps) {
  const { t } = useTranslation(['connection', 'common']);
  return (
    <Select
      label={t('disclosure.label')}
      required
      requiredLabel={t('validation.requiredMark', { ns: 'common' })}
      placeholder={t('disclosure.placeholder')}
      options={DISCLOSURE.map((v) => ({ value: v, label: t(`disclosure.option.${v}`) }))}
      hint={hint}
      value={value ?? ''}
      disabled={disabled}
      onChange={(e) => e.target.value && onChange(e.target.value as Disclosure)}
    />
  );
}
