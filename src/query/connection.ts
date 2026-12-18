import {
  acceptConnection,
  createConnectionRequest,
  disconnectConnection,
  getConnection,
  getReceivedConnectionsPage,
  getSentConnectionsPage,
  rejectConnection,
  resubmitConnection,
  withdrawConnection,
  type CreateConnectionInput,
  type RejectConnectionInput,
} from '@/api/connection';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { refetchRelations, refreshRelations } from '@/query/invalidation';

export const sentConnectionsQueryKey = ['connections', 'sent'] as const;
export const receivedConnectionsQueryKey = ['connections', 'received'] as const;
const connectionQueryKey = (id: string | null) => ['connections', 'one', id] as const;

export const useSentConnectionsPageQuery = (query: string) =>
  useQuery({
    queryKey: [...sentConnectionsQueryKey, query],
    queryFn: () => getSentConnectionsPage(query),
    placeholderData: keepPreviousData,
  });
export const useReceivedConnectionsPageQuery = (query: string) =>
  useQuery({
    queryKey: [...receivedConnectionsQueryKey, query],
    queryFn: () => getReceivedConnectionsPage(query),
    placeholderData: keepPreviousData,
  });

/** Loads a connection by ID when selected; a null ID disables the request. */
export const useConnectionQuery = (id: string | null) =>
  useQuery({ queryKey: connectionQueryKey(id), queryFn: () => getConnection(id ?? ''), enabled: Boolean(id) });

// The mutation stays pending until the network is fresh, so the getting-started guide moves
// straight to the next step instead of pointing at the old one while the dialog closes.
const refreshAfterChoice = (queryClient: ReturnType<typeof useQueryClient>) =>
  Promise.all([
    refetchRelations(queryClient),
    ...[['auth', 'me'], ['myCompany']].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
  ]);
export const useCreateConnectionMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateConnectionInput) => createConnectionRequest(input),
    onSuccess: () => refreshAfterChoice(qc),
  });
};
export const useAcceptConnectionMutation = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: acceptConnection, onSuccess: () => refreshAfterChoice(qc) });
};
export const useRejectConnectionMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: RejectConnectionInput }) => rejectConnection(id, input),
    onSuccess: () => refreshRelations(qc),
  });
};
export const useResubmitConnectionMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Omit<CreateConnectionInput, 'companyId'> }) =>
      resubmitConnection(id, input),
    onSuccess: () => refreshRelations(qc),
  });
};
/** Withdraws a request and removes its cached detail after success. */
export const useWithdrawConnectionMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: withdrawConnection,
    onSuccess: (_, id) => {
      qc.removeQueries({ queryKey: connectionQueryKey(id) });
      refreshRelations(qc);
    },
  });
};
export const useDisconnectConnectionMutation = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: disconnectConnection, onSuccess: () => refreshRelations(qc) });
};
