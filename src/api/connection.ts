import { z } from 'zod';
import { apiRequest } from '@/shared/api/client';
import { pageSchema } from '@/shared/api/list';
import type { Disclosure } from '@/constants/connection';
import { connectionRowSchema, type ConnectionRejectBody, type ConnectionRequestBody } from '@/schema/connection';

const connectionPageSchema = pageSchema(connectionRowSchema);
export const getSentConnectionsPage = (query: string) =>
  apiRequest(`/connections/sent?${query}`, { schema: connectionPageSchema });
export const getReceivedConnectionsPage = (query: string) =>
  apiRequest(`/connections/received?${query}`, { schema: connectionPageSchema });
export const getConnection = (id: string) =>
  apiRequest(`/connections/${encodeURIComponent(id)}`, { schema: connectionRowSchema });

export type CreateConnectionInput = ConnectionRequestBody;
export type RejectConnectionInput = ConnectionRejectBody;

export const createConnectionRequest = (input: CreateConnectionInput) =>
  apiRequest('/connections', { method: 'POST', body: input, schema: connectionRowSchema });
/** Accepts a request and optionally applies a disclosure preference. */
export const acceptConnection = ({ id, disclosure }: { id: string; disclosure?: Disclosure }) =>
  apiRequest(`/connections/${encodeURIComponent(id)}/accept`, {
    method: 'POST',
    body: { disclosure },
    schema: connectionRowSchema,
  });
export const rejectConnection = (id: string, input: RejectConnectionInput) =>
  apiRequest(`/connections/${encodeURIComponent(id)}/reject`, {
    method: 'POST',
    body: input,
    schema: connectionRowSchema,
  });
/** Updates a previous request with revised details, retaining its partner. */
export const resubmitConnection = (id: string, input: Omit<CreateConnectionInput, 'companyId'>) =>
  apiRequest(`/connections/${encodeURIComponent(id)}/resubmit`, {
    method: 'POST',
    body: input,
    schema: connectionRowSchema,
  });
export const withdrawConnection = (id: string) =>
  apiRequest(`/connections/${encodeURIComponent(id)}`, { method: 'DELETE', schema: z.null() });
export const disconnectConnection = (id: string) =>
  apiRequest(`/connections/${encodeURIComponent(id)}/disconnect`, { method: 'POST', schema: connectionRowSchema });
