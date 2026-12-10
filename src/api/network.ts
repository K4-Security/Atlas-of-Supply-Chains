import { apiRequest } from '@/shared/api/client';
import { supplyNetworkSchema } from '@/schema/network';

export const getSupplyNetwork = () => apiRequest('/network', { schema: supplyNetworkSchema });
