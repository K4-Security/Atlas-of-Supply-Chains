import { hashKey, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { resetGuide } from '@/lib/guide/storage';
import { createAccount, getInvite, getMe, login, logout } from '@/api/auth';
import type { AdminSession } from '@/schema/admin';
import type { LoginInput, Me } from '@/schema/auth';
import { ApiError } from '@/shared/api/client';
import { useUserStore } from '@/store/authStore';

export const meQueryKey = ['auth', 'me'] as const;

/** Every admin query starts with this key, so a company session never reads operator data from the cache. */
export const adminQueryKey = ['admin'] as const;
export const adminSessionQueryKey = [...adminQueryKey, 'session'] as const;

/** Drops every cached query and stores the operator session; company data must not survive the switch. */
export const setAdminSession = (queryClient: QueryClient, session: AdminSession | null) => {
  queryClient.removeQueries();
  useUserStore.setState({ user: null, signedOutByUser: session === null });
  queryClient.setQueryData(meQueryKey, null);
  queryClient.setQueryData(adminSessionQueryKey, session);
};

/** Updates the cached session and drops other cached queries so another account cannot inherit their data. */
export const setSessionUser = (queryClient: QueryClient, me: Me | null) => {
  void queryClient.cancelQueries({ queryKey: meQueryKey, exact: true });
  const meHash = hashKey(meQueryKey);
  queryClient.removeQueries({ predicate: (query) => query.queryHash !== meHash });
  useUserStore.setState({ user: me?.user ?? null, signedOutByUser: me === null });
  queryClient.setQueryData(meQueryKey, me);
};

/** Keeps the user store in sync with the session query. Returns the cache unsubscribe function. */
export const syncUserStore = (queryClient: QueryClient) => {
  const sync = () => {
    const user = queryClient.getQueryData<Me | null>(meQueryKey)?.user ?? null;
    const state = useUserStore.getState();
    if (state.user !== user || (user && state.signedOutByUser)) {
      useUserStore.setState({ user, signedOutByUser: user ? false : state.signedOutByUser });
    }
  };
  const hash = hashKey(meQueryKey);
  const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
    if (event.query.queryHash === hash && (event.type === 'updated' || event.type === 'removed')) sync();
  });
  sync();
  return unsubscribe;
};

/** Returns the current session or null for an unauthorized response. Polls while identity verification is pending. */
export const useMeQuery = () =>
  useQuery<Me | null>({
    queryKey: meQueryKey,
    queryFn: async () => {
      try {
        return await getMe();
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
    staleTime: 60_000,
    retry: false,
    refetchInterval: (query) => (query.state.data?.company?.identifierStatus === 'VERIFYING' ? 1000 : false),
  });

/** Looks up an invite by code without retrying failed lookups. */
export const useInviteQuery = (code: string) =>
  useQuery({
    queryKey: ['invites', code],
    queryFn: () => getInvite(code),
    retry: false,
  });

export const useCreateAccountMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createAccount,
    onSuccess: ({ me }) => {
      resetGuide(me.user.id);
      setSessionUser(queryClient, me);
    },
  });
};

export const useLoginMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LoginInput) => login(input),
    onSuccess: (session) => {
      if (session.kind === 'admin') {
        setAdminSession(queryClient, session);
        return;
      }
      resetGuide(session.user.id);
      setSessionUser(queryClient, session);
    },
  });
};

export const useLogoutMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    onSuccess: () => setSessionUser(queryClient, null),
  });
};
