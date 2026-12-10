import { getSupplyNetwork } from '@/api/network';
import { useQuery } from '@tanstack/react-query';

export const supplyNetworkQueryKey = ['supplyNetwork'] as const;

export const useSupplyNetworkQuery = () => useQuery({ queryKey: supplyNetworkQueryKey, queryFn: getSupplyNetwork });
