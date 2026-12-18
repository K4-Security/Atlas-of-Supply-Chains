import type { StatusTone } from '@/shared/ui/StatusChip';

import type {
  IdentifierDisplay,
  IdentifierItemResult,
  IdentifierRunStatus,
  IdentifierStatus,
} from '@/constants/identifier';

export const IDENTIFIER_STATUS_TONE = {
  UNREGISTERED: 'neutral',
  VERIFYING: 'info',
  VERIFIED: 'success',
  FAILED: 'danger',
} as const satisfies Record<IdentifierStatus, StatusTone>;

export const IDENTIFIER_DISPLAY_TONE = { ...IDENTIFIER_STATUS_TONE, EXPIRED: 'caution' } as const satisfies Record<
  IdentifierDisplay,
  StatusTone
>;

export const IDENTIFIER_ITEM_TONE = {
  NOT_ENTERED: 'neutral',
  UNVERIFIED: 'pending',
  VERIFYING: 'info',
  PASSED: 'success',
  EXPIRED: 'caution',
  FAILED: 'danger',
} as const satisfies Record<IdentifierItemResult, StatusTone>;

export const IDENTIFIER_RUN_TONE = {
  VERIFYING: 'info',
  VERIFIED: 'success',
  FAILED: 'danger',
} as const satisfies Record<IdentifierRunStatus, StatusTone>;
