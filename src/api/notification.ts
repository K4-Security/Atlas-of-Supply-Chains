import { z } from 'zod';
import { apiRequest } from '@/shared/api/client';
import { NOTIFICATION_PAGE_SIZE, notificationListSchema } from '@/schema/notification';

/** Reads a zero-based page of notifications, with totals across the full list. */
export const getNotifications = (page = 0) =>
  apiRequest(`/notifications?page=${page}&pageSize=${NOTIFICATION_PAGE_SIZE}`, { schema: notificationListSchema });

export const markNotificationRead = (id: string) =>
  apiRequest(`/notifications/${encodeURIComponent(id)}/read`, { method: 'POST', schema: z.null() });

/** Marks all notifications read and returns the number updated. */
export const markAllNotificationsRead = () =>
  apiRequest('/notifications/read-all', { method: 'POST', schema: z.object({ updated: z.number() }) });
