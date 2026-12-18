import type { ReactNode } from 'react';

import type { NetworkDirection } from '@/constants/network';
import type { NetworkNode, SupplyNetwork } from '@/schema/network';

export type SupplyNetworkGraphProps = {
  /** The whole network, for details and for the state of your own company. */
  network: SupplyNetwork;
  /** The nodes the API returned for `direction`; the whole network when omitted. */
  nodes?: NetworkNode[];
  size: 'compact' | 'full' | 'large';
  direction?: NetworkDirection;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  detail?: ReactNode;
  onDeselect?: () => void;
};
