import {
  useInfiniteQuery,
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';

import { closeChat, getChats, getChatThread, markChatRead, reopenChat, sendChatMessage } from '@/api/chat';
import type { ChatList, ChatStatus, ChatThread } from '@/schema/chat';
import { ApiError } from '@/shared/api/client';

export const chatsQueryKey = ['chats'] as const;
const listKey = [...chatsQueryKey, 'list'] as const;
const readKey = [...chatsQueryKey, 'read'] as const;
type ChatRead = Parameters<typeof markChatRead>[0];

function markVisibleChats(data: InfiniteData<ChatList>, reads: ChatRead[]) {
  const readIds = new Map(reads.map((read) => [read.conversationId, read.lastReadMessageId]));
  const matches = (item: ChatList['items'][number]) =>
    readIds.has(item.conversationId) && readIds.get(item.conversationId) === item.lastMessage?.id;
  const count = data.pages
    .flatMap((page) => page.items)
    .filter(matches)
    .reduce((sum, item) => sum + item.unreadCount, 0);
  return data.pages.map((page) => ({
    ...page,
    unreadCount: page.unreadCount === undefined ? undefined : Math.max(0, page.unreadCount - count),
    items: page.items.map((item) => (matches(item) ? { ...item, unreadCount: 0 } : item)),
  }));
}

const threadKey = (companyId: string) => [...chatsQueryKey, 'company', companyId] as const;

/** ACTIVE feeds the menu badge; CLOSED rooms stay out of it and are listed only on request. */
export function useChatsQuery(status: ChatStatus = 'ACTIVE') {
  const pending = useMutationState({
    filters: { mutationKey: readKey, status: 'pending' },
    select: (mutation) => mutation.state.variables as ChatRead,
  });
  const query = useInfiniteQuery({
    queryKey: [...listKey, status],
    queryFn: ({ pageParam }) => getChats(status, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    refetchInterval: status === 'ACTIVE' && pending.length === 0 ? 30_000 : false,
  });
  const pages = query.data && pending.length ? markVisibleChats(query.data, pending) : query.data?.pages;
  return {
    ...query,
    data: pages && {
      items: pages.flatMap((page) => page.items),
      unreadCount: pages[0]?.unreadCount ?? pages[0]?.items.reduce((sum, item) => sum + item.unreadCount, 0) ?? 0,
    },
  };
}

/** Loads a thread by partner company ID and polls for updates while a company is selected. */
export const useChatThreadQuery = (companyId: string | null) =>
  useQuery({
    queryKey: threadKey(companyId ?? ''),
    queryFn: () => getChatThread(companyId!),
    enabled: companyId !== null,
    refetchInterval: 15_000,
  });

/** Sends a message to the selected partner and updates the cached thread on success. */
export const useSendChatMessageMutation = (companyId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => sendChatMessage({ companyId, body }),
    onSuccess: async (message) => {
      await queryClient.cancelQueries({ queryKey: threadKey(companyId) });
      queryClient.setQueryData<ChatThread>(threadKey(companyId), (thread) =>
        thread && !thread.messages.some((item) => item.id === message.id)
          ? { ...thread, conversationId: message.conversationId, messages: [...thread.messages, message] }
          : thread,
      );
      void queryClient.invalidateQueries({ queryKey: listKey });
    },
    // A 409 means the room was closed or the connection ended meanwhile; reload the thread to show why.
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409)
        void queryClient.invalidateQueries({ queryKey: threadKey(companyId) });
    },
  });
};

/** Persists a thread's read position and updates cached chat state. Calls the supplied callback on failure. */
export const useMarkChatReadMutation = (onError: (error: unknown) => void) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: readKey,
    mutationFn: markChatRead,
    onSuccess: async (_, read) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      queryClient.setQueriesData<InfiniteData<ChatList>>(
        { queryKey: listKey },
        (data) => data && { ...data, pages: markVisibleChats(data, [read]) },
      );
    },
    onError,
    onSettled: () => {
      // Mutation status changes after onSettled, including when two requests settle together.
      setTimeout(() => {
        if (queryClient.isMutating({ mutationKey: readKey }) === 0) {
          void queryClient.invalidateQueries({ queryKey: listKey }, { cancelRefetch: false });
        }
      }, 0);
    },
  });
};

export const useCloseChatMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: closeChat,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: chatsQueryKey }),
  });
};

export const useReopenChatMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reopenChat,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: chatsQueryKey }),
  });
};
