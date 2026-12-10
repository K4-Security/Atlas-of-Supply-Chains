import type { StatusTone } from '@/shared/ui/StatusChip';

import type { DataStatus, RequestStage } from '@/constants/onboarding';


export const DATA_STATUS_TONE = {
  MISSING: 'neutral',
  VERIFYING: 'info',
  MISMATCH: 'danger',
  DONE: 'success',
} as const satisfies Record<DataStatus, StatusTone>;

export const REQUEST_STAGE_TONE = {
  REQUESTED: 'pending',
  SUBMITTED: 'info',
  APPROVED: 'success',
  CANCELLED: 'neutral',
} as const satisfies Record<RequestStage, StatusTone>;
