import {
  approveDataRequest,
  approveExtension,
  cancelDataRequest,
  clearDataItem,
  createDataRequest,
  finalSubmitDataRequest,
  getDataRequest,
  getReceivedDataRequestsPage,
  getSentDataRequestsPage,
  rejectExtension,
  requestExtension,
  returnDataRequest,
  submitDataItem,
  updateDataRequest,
} from '@/api/onboarding';
import type { DataRequest } from '@/schema/onboarding';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { refreshRelations } from '@/query/invalidation';

const FAST_POLL_WINDOW_MS = 60_000;
const verificationPollInterval = (requests: DataRequest[] = []) => {
  const now = Date.now();
  let pending = false;
  for (const request of requests) {
    for (const item of request.items) {
      if (item.status !== 'VERIFYING') continue;
      pending = true;
      if (item.updatedAt && now - Date.parse(item.updatedAt) < FAST_POLL_WINDOW_MS) return 1000;
    }
  }
  return pending ? 10_000 : false;
};

/** Reads a sent or received request page. Polls while a draft in the page is being verified. */
export const useDataRequestsPageQuery = (side: 'sent' | 'received', query: string) =>
  useQuery({
    queryKey: ['dataRequests', side, 'page', query],
    queryFn: () => (side === 'sent' ? getSentDataRequestsPage : getReceivedDataRequestsPage)(query),
    placeholderData: keepPreviousData,
    refetchInterval: (q) => verificationPollInterval(q.state.data?.items),
  });
/** Loads the selected request and polls pending draft checks. A null ID disables the query. */
export const useDataRequestQuery = (id: string | null) =>
  useQuery({
    queryKey: ['dataRequests', 'one', id],
    queryFn: () => getDataRequest(id ?? ''),
    enabled: Boolean(id),
    refetchInterval: (q) => verificationPollInterval(q.state.data ? [q.state.data] : undefined),
  });

const useRequestMutation = <Input>(mutationFn: (input: Input) => Promise<DataRequest>) => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => refreshRelations(queryClient) });
};

export const useCreateDataRequestMutation = () => useRequestMutation(createDataRequest);

export const useApproveDataRequestMutation = () => useRequestMutation(approveDataRequest);

export const useSubmitDataItemMutation = () => useRequestMutation(submitDataItem);

export const useClearDataItemMutation = () => useRequestMutation(clearDataItem);

export const useFinalSubmitMutation = () => useRequestMutation(finalSubmitDataRequest);
export const useUpdateDataRequestMutation = () => useRequestMutation(updateDataRequest);
export const useCancelDataRequestMutation = () => useRequestMutation(cancelDataRequest);
export const useReturnDataRequestMutation = () => useRequestMutation(returnDataRequest);

export const useRequestExtensionMutation = () => useRequestMutation(requestExtension);
export const useApproveExtensionMutation = () => useRequestMutation(approveExtension);
export const useRejectExtensionMutation = () => useRequestMutation(rejectExtension);
