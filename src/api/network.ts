import { apiRequest } from '@/shared/api/client';
import { supplyNetworkSchema, type NetworkSide } from '@/schema/network';

/** Conditions the API applies to the network; an empty term and a null side leave it whole. */
export type NetworkSearch = { q: string; side: NetworkSide | null };

/** Reads the supply network and records the answer time as `supply-map:api-initial` or `supply-map:api-search`. */
export const getSupplyNetwork = async ({ q, side }: NetworkSearch) => {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (side) params.set('side', side);
  const start = performance.now();
  const network = await apiRequest(params.size ? `/network?${params}` : '/network', { schema: supplyNetworkSchema });
  performance.measure(params.size ? 'supply-map:api-search' : 'supply-map:api-initial', { start });
  return network;
};
