import type { ConnectionStatus } from '@/constants/connection';

export const NETWORK_STATUS = ['REQUESTED', 'CONNECTED', 'REJECTED'] as const satisfies readonly ConnectionStatus[];

export const NETWORK_DIRECTIONS = ['all', 'suppliers', 'customers'] as const;
export type NetworkDirection = (typeof NETWORK_DIRECTIONS)[number];

export const NETWORK_COLUMNS = ['supplierTier2', 'supplierTier1', 'customerTier1', 'customerTier2'] as const;
