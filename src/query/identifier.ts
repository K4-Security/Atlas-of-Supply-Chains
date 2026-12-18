import {
  getIdentifierResult,
  validateVleiCredential,
  updateIdentifierItem,
  removeIdentifierItem,
  requestIdentifierRecheck,
  saveVleiCredential,
} from '@/api/identifier';
import type { IdentifierResult, UpdateIdentifierItemInput, IdentifierRecheckInput } from '@/schema/identifier';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { refreshIdentifierViews } from '@/query/invalidation';

export const identifierResultQueryKey = ['identifier', 'me'] as const;

/**
 * Reads the current company's identifier record.
 *
 * @remarks
 * Polling continues in background tabs while verification is pending. When a run settles, dependent views are invalidated.
 */
export const useIdentifierResultQuery = () => {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: identifierResultQueryKey,
    queryFn: async () => {
      const previous = queryClient.getQueryData<IdentifierResult>(identifierResultQueryKey);
      const result = await getIdentifierResult();
      if (previous?.status === 'VERIFYING' && result.status !== 'VERIFYING') refreshIdentifierViews(queryClient);
      return result;
    },
    refetchInterval: (query) => (query.state.data?.status === 'VERIFYING' ? 500 : false),
    refetchIntervalInBackground: true,
  });
};

/** Checks a credential before saving it. The validation request does not replace the stored credential. */
export const useValidateVleiMutation = () => useMutation({ mutationFn: validateVleiCredential });

/** Saves an identifier and refreshes its dependent views without starting verification. */
export const useUpdateIdentifierItemMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateIdentifierItemInput) => updateIdentifierItem(input),
    onSuccess: (result) => {
      queryClient.setQueryData(identifierResultQueryKey, result);
      refreshIdentifierViews(queryClient);
    },
  });
};

/** Stores a credential as unverified and refreshes cached identifier views after success. */
export const useSaveVleiMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveVleiCredential,
    onSuccess: (result) => {
      queryClient.setQueryData(identifierResultQueryKey, result);
      refreshIdentifierViews(queryClient);
    },
  });
};

/** Removes an identifier and refreshes views whose status depends on the remaining items. */
export const useRemoveIdentifierItemMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: removeIdentifierItem,
    onSuccess: (result) => {
      queryClient.setQueryData(identifierResultQueryKey, result);
      refreshIdentifierViews(queryClient);
    },
  });
};

/** Starts verification and seeds the query cache so the pending result can be polled immediately. */
export const useRequestIdentifierRecheckMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: IdentifierRecheckInput) => requestIdentifierRecheck(input),
    onSuccess: (result) => {
      queryClient.setQueryData(identifierResultQueryKey, result);
      refreshIdentifierViews(queryClient);
    },
  });
};
