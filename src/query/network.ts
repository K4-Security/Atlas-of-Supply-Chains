import { getSupplyNetwork, type NetworkSearch } from '@/api/network';
import { useQuery } from '@tanstack/react-query';

import type { SupplyNetwork } from '@/schema/network';

export const supplyNetworkQueryKey = ['supplyNetwork'] as const;

/** Reads the supply network; pass refetchInterval to poll, for example while waiting on another company's answer. */
export const useSupplyNetworkQuery = (options?: {
  refetchInterval?: (data: SupplyNetwork | undefined) => number | false;
}) =>
  useQuery({
    queryKey: supplyNetworkQueryKey,
    queryFn: () => getSupplyNetwork({ q: '', side: null }),
    refetchInterval: options?.refetchInterval ? (query) => options.refetchInterval?.(query.state.data) ?? false : false,
  });

/** Reads the network narrowed by the API. Its key starts with the whole network's key, so both are refreshed together. */
export const useSupplyNetworkSearchQuery = (search: NetworkSearch, enabled: boolean) =>
  useQuery({ queryKey: [...supplyNetworkQueryKey, search], queryFn: () => getSupplyNetwork(search), enabled });
