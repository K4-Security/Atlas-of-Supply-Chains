import { z } from 'zod';
import { apiRequest } from '@/shared/api/client';
import { pageSchema } from '@/shared/api/list';
import type { SearchField, SearchIdentifierFilter, SearchRelationFilter } from '@/constants/company';
import type { Disclosure } from '@/constants/connection';
import { toCompanyBody, inviteLinkSchema, businessCheckSchema, numberCheckSchema, companyDetailSchema, myCompanySchema, type CompanyInfoInput, companySearchSchema, searchCompanySchema } from '@/schema/company';

export const getInviteLink = () => apiRequest('/companies/me/invite-link', { schema: inviteLinkSchema });

export const getMyCompany = () => apiRequest('/companies/me', { schema: myCompanySchema });
export const updateMyCompany = (input: CompanyInfoInput) =>
  apiRequest('/companies/me', { method: 'PUT', body: toCompanyBody(input), schema: myCompanySchema });
export const cancelRegistration = () => apiRequest('/companies/me', { method: 'DELETE', schema: z.null() });

export const getCompanyDetail = (id: string) => apiRequest(`/companies/${encodeURIComponent(id)}`, { schema: companyDetailSchema });

/** Checks a VAT number in its country without changing the profile. */
export const checkVatNumber = (input: { country: string; number: string }) =>
  apiRequest('/companies/number-check', { method: 'POST', body: input, schema: numberCheckSchema, skipAuthRedirect: true });

/** Checks a Korean registration number against the supplied representative and opening date. */
export const validateBusinessNumber = (input: { businessNumber: string; representativeName: string; openingDate: string }) =>
  apiRequest('/companies/business-number/validate', { method: 'POST', body: input, schema: businessCheckSchema, skipAuthRedirect: true });
export const sendIdentifierNotice = (companyId: string) => apiRequest(`/companies/${encodeURIComponent(companyId)}/identifier-notice`, { method: 'POST', schema: z.null() });
export const setDisclosure = (disclosure: Disclosure) => apiRequest('/companies/me/disclosure', { method: 'PUT', body: { disclosure }, schema: myCompanySchema });

/** Structured filters for company search. Scope can restrict results to existing partners. */
export type CompanySearchParams = {
  q: string;
  field: SearchField;
  identifier: SearchIdentifierFilter[];
  relation: SearchRelationFilter[];
  scope?: 'partners';
};

/** Returns the first page of matches for structured filters, up to the API's 100-row maximum. */
export const searchCompanies = async ({ q, field, identifier, relation, scope }: CompanySearchParams) => {
  // Unpaged callers get the first 100 rows, the largest page the server returns
  const params = new URLSearchParams({ q, field, page: '0', pageSize: '100' });
  if (scope) params.set('scope', scope);
  if (identifier.length) params.set('identifier', identifier.join(','));
  if (relation.length) params.set('relation', relation.join(','));
  return (await apiRequest(`/companies/search?${params}`, { schema: companySearchSchema })).items;
};

const companyPageSchema = pageSchema(searchCompanySchema);
/** Returns a company page with counts for the supplied serialized filters. */
export const searchCompaniesPage = (query: string) => apiRequest(`/companies/search?${query}`, { schema: companyPageSchema });
