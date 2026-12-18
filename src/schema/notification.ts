import { z } from 'zod';

import { pageSchema } from '@/shared/api/list';
import { linkTargetSchema } from '@/shared/config/linkTarget';

import { NOTIFICATION_KIND } from '@/constants/notification';

export const notificationSchema = z.object({
  id: z.string(),
  kind: z.enum(NOTIFICATION_KIND),
  subjectName: z.string().nullable(),
  result: z.string().nullable(),
  itemName: z.string().nullable().default(null),
  itemCode: z.string().nullable().default(null),
  actionRequired: z.boolean().default(false),
  target: linkTargetSchema.nullable().default(null),
  read: z.boolean(),
  createdAt: z.string(),
});
export type Notification = z.infer<typeof notificationSchema>;

/** A page of notifications, newest first; `unreadCount` and `actionCount` cover every notification, not just the page. */
export const notificationListSchema = pageSchema(notificationSchema).extend({
  unreadCount: z.number(),
  actionCount: z.number(),
});
/** Notification page with the same aggregate counts used by the badge. */
export type NotificationPage = z.infer<typeof notificationListSchema>;

export const NOTIFICATION_PAGE_SIZE = 8;
