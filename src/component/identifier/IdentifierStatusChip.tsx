'use client';

import { useTranslation } from 'react-i18next';

import { StatusChip } from '@/shared/ui/StatusChip';

import { identifierDisplay, type IdentityValidity, type IdentifierStatus } from '@/constants/identifier';
import { IDENTIFIER_DISPLAY_TONE } from '@/lib/identifier/tones';

export function IdentifierStatusChip({ status, validity }: { status: IdentifierStatus; validity: IdentityValidity | null }) {
  const { t } = useTranslation('company');
  const display = identifierDisplay(status, validity);
  return <StatusChip tone={IDENTIFIER_DISPLAY_TONE[display]}>{t(`identifyStatus.${display}`)}</StatusChip>;
}
