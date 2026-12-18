import type { ConnectionStatus } from '@/constants/connection';

export const NETWORK_STATUS = ['REQUESTED', 'CONNECTED', 'REJECTED'] as const satisfies readonly ConnectionStatus[];

export const NETWORK_DIRECTIONS = ['all', 'suppliers', 'customers'] as const;
export type NetworkDirection = (typeof NETWORK_DIRECTIONS)[number];
/** The `side` each direction filter sends to GET /api/network. */
export const DIRECTION_SIDE = { all: null, suppliers: 'DOWN', customers: 'UP' } as const satisfies Record<
  NetworkDirection,
  string | null
>;

export const NETWORK_COLUMNS = ['supplierTier2', 'supplierTier1', 'customerTier1', 'customerTier2'] as const;
