import { getNotifications, markAllNotificationsRead, markNotificationRead } from '@/api/notification';
import type { NotificationPage } from '@/schema/notification';
import {
  useInfiniteQuery,
  useMutation,
  useMutationState,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';

export const notificationsQueryKey = ['notifications'] as const;
const readKey = [...notificationsQueryKey, 'read'] as const;

type NotificationData = InfiniteData<NotificationPage>;

// null marks all notifications, including unloaded pages.
function markPages(data: NotificationData, ids: ReadonlySet<string | null>): NotificationData {
  const all = ids.has(null);
  const count = new Set(
    data.pages.flatMap((page) => page.items.filter((item) => !item.read && ids.has(item.id)).map((item) => item.id)),
  ).size;
  return {
    ...data,
    pages: data.pages.map((page) => ({
      ...page,
      unreadCount: all ? 0 : Math.max(0, page.unreadCount - count),
      items: page.items.map((item) => (!item.read && (all || ids.has(item.id)) ? { ...item, read: true } : item)),
    })),
  };
}

/** Flattens loaded notification pages and projects pending read actions into the badge and list. */
export function useNotificationsQuery() {
  const pending = useMutationState({
    filters: { mutationKey: readKey, status: 'pending' },
    select: (mutation) => mutation.state.variables as string | null,
  });
  const query = useInfiniteQuery({
    queryKey: notificationsQueryKey,
    queryFn: ({ pageParam }) => getNotifications(pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) => ((last.page + 1) * last.pageSize < last.total ? last.page + 1 : undefined),
    refetchInterval: pending.length ? false : 30_000,
  });
  const pages = (query.data && pending.length ? markPages(query.data, new Set(pending)) : query.data)?.pages;
  return {
    ...query,
    data: pages && {
      items: pages.flatMap((page) => page.items),
      total: pages[0]?.total ?? 0,
      unreadCount: pages[0]?.unreadCount ?? 0,
      actionCount: pages[0]?.actionCount ?? 0,
    },
    reading: pending.length > 0,
  };
}

/** Marks one notification read by ID, or all when passed null. Reports failures through the supplied callback. */
export function useReadNotifications(onFailed: (error: unknown, id: string | null) => void) {
  const queryClient = useQueryClient();
  const { mutate } = useMutation({
    mutationKey: readKey,
    mutationFn: async (id: string | null) => {
      if (id === null) await markAllNotificationsRead();
      else await markNotificationRead(id);
    },
    onSuccess: async (_, id) => {
      await queryClient.cancelQueries({ queryKey: notificationsQueryKey });
      queryClient.setQueryData<NotificationData>(
        notificationsQueryKey,
        (data) => data && markPages(data, new Set([id])),
      );
    },
    onError: onFailed,
    onSettled: () => {
      // Mutation status changes after onSettled, including when two requests settle together.
      setTimeout(() => {
        if (queryClient.isMutating({ mutationKey: readKey }) === 0) {
          void queryClient.invalidateQueries({ queryKey: notificationsQueryKey }, { cancelRefetch: false });
        }
      }, 0);
    },
  });

  return (id: string | null) => {
    const pending = queryClient.getMutationCache().findAll({ mutationKey: readKey, status: 'pending' });
    if (!pending.some((mutation) => mutation.state.variables === id || mutation.state.variables === null)) mutate(id);
  };
}
