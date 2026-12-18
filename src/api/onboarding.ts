import { apiRequest } from '@/shared/api/client';
import { pageSchema } from '@/shared/api/list';
import {
  dataRequestSchema,
  type CreateDataRequestInput,
  type RejectExtensionInput,
  type RequestExtensionInput,
  type ReturnDataRequestInput,
  type SubmitDataItemInput,
  type UpdateDataRequestInput,
} from '@/schema/onboarding';

export const approveDataRequest = (id: string) =>
  apiRequest(`/data-requests/${encodeURIComponent(id)}/approve`, { method: 'POST', schema: dataRequestSchema });
export const createDataRequest = (input: CreateDataRequestInput) =>
  apiRequest('/data-requests', { method: 'POST', body: input, schema: dataRequestSchema });
/** Saves a draft item and starts verification before final submission. */
export const submitDataItem = ({ requestId, itemId, ...input }: SubmitDataItemInput) =>
  apiRequest(`/data-requests/${encodeURIComponent(requestId)}/items/${encodeURIComponent(itemId)}/draft`, {
    method: 'PUT',
    body: input,
    schema: dataRequestSchema,
  });

export const clearDataItem = ({ requestId, itemId }: { requestId: string; itemId: string }) =>
  apiRequest(`/data-requests/${encodeURIComponent(requestId)}/items/${encodeURIComponent(itemId)}/draft`, {
    method: 'DELETE',
    schema: dataRequestSchema,
  });

/** Sends verified items to the requester for review. */
export const finalSubmitDataRequest = (requestId: string) =>
  apiRequest(`/data-requests/${encodeURIComponent(requestId)}/submit`, { method: 'POST', schema: dataRequestSchema });
export const updateDataRequest = ({ requestId, ...input }: UpdateDataRequestInput) =>
  apiRequest(`/data-requests/${encodeURIComponent(requestId)}`, {
    method: 'PUT',
    body: input,
    schema: dataRequestSchema,
  });
export const cancelDataRequest = (requestId: string) =>
  apiRequest(`/data-requests/${encodeURIComponent(requestId)}/cancel`, { method: 'POST', schema: dataRequestSchema });
export const returnDataRequest = ({ requestId, ...input }: ReturnDataRequestInput) =>
  apiRequest(`/data-requests/${encodeURIComponent(requestId)}/return`, {
    method: 'POST',
    body: input,
    schema: dataRequestSchema,
  });

export const requestExtension = ({ requestId, ...input }: RequestExtensionInput) =>
  apiRequest(`/data-requests/${encodeURIComponent(requestId)}/extension`, {
    method: 'POST',
    body: input,
    schema: dataRequestSchema,
  });
export const approveExtension = (requestId: string) =>
  apiRequest(`/data-requests/${encodeURIComponent(requestId)}/extension/approve`, {
    method: 'POST',
    schema: dataRequestSchema,
  });
export const rejectExtension = ({ requestId, ...input }: RejectExtensionInput) =>
  apiRequest(`/data-requests/${encodeURIComponent(requestId)}/extension/reject`, {
    method: 'POST',
    body: input,
    schema: dataRequestSchema,
  });

const dataRequestPageSchema = pageSchema(dataRequestSchema);
export const getSentDataRequestsPage = (query: string) =>
  apiRequest(`/data-requests/sent?${query}`, { schema: dataRequestPageSchema });
export const getReceivedDataRequestsPage = (query: string) =>
  apiRequest(`/data-requests/received?${query}`, { schema: dataRequestPageSchema });
/** Reads a single data request as visible to the signed-in company. */
export const getDataRequest = (id: string) =>
  apiRequest(`/data-requests/${encodeURIComponent(id)}`, { schema: dataRequestSchema });
