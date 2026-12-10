import type { ReactNode } from 'react';

import type { NetworkDirection } from '@/constants/network';
import type { SupplyNetwork } from '@/schema/network';

export type SupplyNetworkGraphProps = {
  network: SupplyNetwork;
  size: 'compact' | 'full' | 'large';
  direction?: NetworkDirection;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  detail?: ReactNode;
  onDeselect?: () => void;
};
