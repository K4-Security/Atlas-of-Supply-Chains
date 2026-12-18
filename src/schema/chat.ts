import { z } from 'zod';

import { requiredLongText } from '@/shared/lib/schema';

export const CHAT_MESSAGE_MAX = 2000;
/** Messages per thread page; the server fixes it (IF-ASC-050). */
export const CHAT_PAGE_SIZE = 50;
export const CHAT_LIST_PAGE_SIZE = 20;
/** Conversation and message ids are numeric strings (chat_conversation.id, chat_message.id). */
export const MESSAGE_ID = /^\d{1,20}$/;
export const CHAT_BLOCK = ['NOT_CONNECTED', 'DISCONNECTED', 'UNAVAILABLE', 'CLOSED'] as const;
export type ChatBlock = (typeof CHAT_BLOCK)[number];
/** chat_conversation.status: a CLOSED room is read-only for both companies until one of them reopens it. */
export const CHAT_STATUS = ['ACTIVE', 'CLOSED'] as const;
export type ChatStatus = (typeof CHAT_STATUS)[number];

const chatPartySchema = z.object({
  id: z.string(),
  name: z.string(),
  did: z.string().nullable(),
});

export const chatMessageSchema = z.object({
  id: z.string(),
  conversationId: z.string(),
  senderCompanyId: z.string(),
  mine: z.boolean(),
  body: z.string(),
  createdAt: z.string(),
});
export type ChatMessage = z.infer<typeof chatMessageSchema>;

export const chatSummarySchema = z.object({
  conversationId: z.string(),
  company: chatPartySchema,
  lastMessage: chatMessageSchema.nullable(),
  unreadCount: z.number(),
  canSend: z.boolean(),
  blockedReason: z.enum(CHAT_BLOCK).nullable(),
  status: z.enum(CHAT_STATUS),
  closedAt: z.string().nullable(),
  closedByCompanyId: z.string().nullable(),
  updatedAt: z.string(),
});
export type ChatSummary = z.infer<typeof chatSummarySchema>;
export const chatListSchema = z.object({
  items: z.array(chatSummarySchema),
  nextCursor: z.string().nullish(),
  unreadCount: z.number().optional(),
});
export type ChatList = z.infer<typeof chatListSchema>;

/** Thread page. The first send creates the room; use `nextBeforeMessageId` to fetch older messages when present.
 * A closed room can reopen while its companies remain connected. */
export const chatThreadSchema = z.object({
  conversationId: z.string().nullable(),
  company: chatPartySchema,
  contact: z
    .object({
      representativeName: z.string().nullable(),
      loginEmail: z.string().nullable(),
    })
    .nullish(),
  canSend: z.boolean(),
  blockedReason: z.enum(CHAT_BLOCK).nullable(),
  status: z.enum(CHAT_STATUS),
  closedAt: z.string().nullable(),
  closedByCompanyId: z.string().nullable(),
  canReopen: z.boolean(),
  messages: z.array(chatMessageSchema),
  nextBeforeMessageId: z.string().nullable(),
});
/** Paginated thread with partner details and the actions allowed for the caller. */
export type ChatThread = z.infer<typeof chatThreadSchema>;

export const chatMessageBody = z.strictObject({ body: requiredLongText(CHAT_MESSAGE_MAX) });
export type ChatMessageBody = z.infer<typeof chatMessageBody>;

export const chatReadBody = z.strictObject({ lastReadMessageId: z.string().regex(MESSAGE_ID) });
export type ChatReadBody = z.infer<typeof chatReadBody>;
