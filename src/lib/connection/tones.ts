import type { StatusTone } from '@/shared/ui/StatusChip';

import type { SupplyStatus } from '@/constants/connection';


export const SUPPLY_STATUS_TONE = {
  NOT_CONNECTED: 'neutral',
  REQUESTED: 'pending',
  CONNECTED: 'success',
  REJECTED: 'danger',
} as const satisfies Record<SupplyStatus, StatusTone>;

export function supplyStatusPresentation(status: SupplyStatus, disconnected = false) {
  return disconnected
    ? { tone: SUPPLY_STATUS_TONE.NOT_CONNECTED, label: 'connection:disconnect.status' }
    : { tone: SUPPLY_STATUS_TONE[status], label: 'connection:status.supply.' + status };
}
