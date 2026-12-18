import { z } from 'zod';

import { apiRequest } from '@/shared/api/client';

import { chatListSchema, chatMessageSchema, chatThreadSchema, type ChatStatus } from '@/schema/chat';

const company = (companyId: string) => `/chats/companies/${encodeURIComponent(companyId)}`;
const room = (conversationId: string) => `/chats/${encodeURIComponent(conversationId)}`;

/** Reads a page of conversations for the requested status, before the optional cursor. */
export const getChats = (status: ChatStatus, before?: string) => {
  const params = new URLSearchParams({ status });
  if (before) params.set('before', before);
  return apiRequest(`/chats?${params}`, { schema: chatListSchema });
};

/** Reads a partner thread and uses the message cursor to request older entries. */
export const getChatThread = (companyId: string, beforeMessageId?: string) =>
  apiRequest(
    beforeMessageId
      ? `${company(companyId)}?beforeMessageId=${encodeURIComponent(beforeMessageId)}`
      : company(companyId),
    { schema: chatThreadSchema },
  );

export const sendChatMessage = ({ companyId, body }: { companyId: string; body: string }) =>
  apiRequest(`${company(companyId)}/messages`, { method: 'POST', body: { body }, schema: chatMessageSchema });

export const markChatRead = ({
  conversationId,
  lastReadMessageId,
}: {
  conversationId: string;
  lastReadMessageId: string;
}) => apiRequest(`${room(conversationId)}/read`, { method: 'POST', body: { lastReadMessageId }, schema: z.null() });

export const closeChat = (conversationId: string) =>
  apiRequest(`${room(conversationId)}/close`, { method: 'POST', schema: z.null() });

/** Reopens a closed conversation when the companies remain connected. */
export const reopenChat = (conversationId: string) =>
  apiRequest(`${room(conversationId)}/reopen`, { method: 'POST', schema: z.null() });
