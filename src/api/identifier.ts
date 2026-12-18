import { apiRequest } from '@/shared/api/client';
import type { IdentifierItem } from '@/constants/identifier';
import {
  identifierResultSchema,
  type IdentifierRecheckInput,
  type UpdateIdentifierItemInput,
  identifierCheckSchema,
  type VleiSaveInput,
} from '@/schema/identifier';

export const getIdentifierResult = () => apiRequest('/companies/me/identifiers', { schema: identifierResultSchema });

export const removeIdentifierItem = (item: IdentifierItem) =>
  apiRequest(`/companies/me/identifiers/items/${item}`, { method: 'DELETE', schema: identifierResultSchema });

/** Starts a check for the selected item, or all supported items when no item is supplied. */
export const requestIdentifierRecheck = (input: IdentifierRecheckInput) =>
  apiRequest('/companies/me/identifiers/recheck', { method: 'POST', body: input, schema: identifierResultSchema });

/** Saves an identifier value for a later verification action. */
export const updateIdentifierItem = ({ item, value }: UpdateIdentifierItemInput) =>
  apiRequest(`/companies/me/identifiers/items/${item}`, {
    method: 'PUT',
    body: { value },
    schema: identifierResultSchema,
  });

export const saveVleiCredential = (input: VleiSaveInput) =>
  apiRequest('/companies/me/identifiers/items/VLEI', { method: 'PUT', body: input, schema: identifierResultSchema });

/** Checks a credential before it is saved to the company record. */
export const validateVleiCredential = (credential: string) =>
  apiRequest('/identifiers/vlei/validate', {
    method: 'POST',
    body: { credential },
    schema: identifierCheckSchema,
    skipAuthRedirect: true,
  });
