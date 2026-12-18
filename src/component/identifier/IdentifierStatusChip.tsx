'use client';

import { useTranslations } from 'next-intl';

import { StatusChip } from '@/shared/ui/StatusChip';

import { identifierDisplay, type IdentityValidity, type IdentifierStatus } from '@/constants/identifier';
import { IDENTIFIER_DISPLAY_TONE } from '@/lib/identifier/tones';

export function IdentifierStatusChip({
  status,
  validity,
}: {
  status: IdentifierStatus;
  validity: IdentityValidity | null;
}) {
  const t = useTranslations('company');
  const display = identifierDisplay(status, validity);
  return <StatusChip tone={IDENTIFIER_DISPLAY_TONE[display]}>{t(`identifyStatus.${display}`)}</StatusChip>;
}
