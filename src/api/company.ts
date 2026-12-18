import { z } from 'zod';
import { apiRequest } from '@/shared/api/client';
import { pageSchema } from '@/shared/api/list';
import type { SearchField, SearchIdentifierFilter, SearchRelationFilter } from '@/constants/company';
import type { Disclosure } from '@/constants/connection';
import {
  companyFacetsSchema,
  toCompanyBody,
  inviteLinkSchema,
  businessCheckSchema,
  numberCheckSchema,
  companyDetailSchema,
  myCompanySchema,
  type CompanyInfoInput,
  companySearchSchema,
  searchCompanySchema,
} from '@/schema/company';

export const getInviteLink = () => apiRequest('/companies/me/invite-link', { schema: inviteLinkSchema });

export const getMyCompany = () => apiRequest('/companies/me', { schema: myCompanySchema });
export const updateMyCompany = (input: CompanyInfoInput) =>
  apiRequest('/companies/me', { method: 'PUT', body: toCompanyBody(input), schema: myCompanySchema });
export const cancelRegistration = () => apiRequest('/companies/me', { method: 'DELETE', schema: z.null() });

export const getCompanyDetail = (id: string) =>
  apiRequest(`/companies/${encodeURIComponent(id)}`, { schema: companyDetailSchema });

/** Checks a VAT number in its country without changing the profile. */
export const checkVatNumber = (input: { country: string; number: string }) =>
  apiRequest('/companies/number-check', {
    method: 'POST',
    body: input,
    schema: numberCheckSchema,
    skipAuthRedirect: true,
  });

/** Checks a Korean registration number against the supplied representative and opening date. */
export const validateBusinessNumber = (input: {
  businessNumber: string;
  representativeName: string;
  openingDate: string;
}) =>
  apiRequest('/companies/business-number/validate', {
    method: 'POST',
    body: input,
    schema: businessCheckSchema,
    skipAuthRedirect: true,
  });
export const sendIdentifierNotice = (companyId: string) =>
  apiRequest(`/companies/${encodeURIComponent(companyId)}/identifier-notice`, { method: 'POST', schema: z.null() });
export const setDisclosure = (disclosure: Disclosure) =>
  apiRequest('/companies/me/disclosure', { method: 'PUT', body: { disclosure }, schema: myCompanySchema });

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
export const searchCompaniesPage = (query: string) =>
  apiRequest(`/companies/search?${query}`, { schema: companyPageSchema });

/** Conditions for choosing a data request partner. `termCountries` are the countries whose displayed name matches `q`. */
export type RequestPartnerSearch = {
  q: string;
  termCountries: string[];
  countries: string[];
  period: string;
  noOpenRequest: boolean;
};

// Connected and verified with no expired identifier: the same rule the API checks again when the request is created.
const REQUEST_PARTNERS = { field: 'ALL', scope: 'partners', identifier: 'VERIFIED' } as const;
const PARTNER_PAGE_SIZE = 20;

/** Returns one page of partners that can receive a data request, the latest connection first. */
export const searchRequestPartners = (
  { q, termCountries, countries, period, noOpenRequest }: RequestPartnerSearch,
  page: number,
) => {
  const params = new URLSearchParams({
    ...REQUEST_PARTNERS,
    sort: 'recent',
    page: String(page),
    pageSize: String(PARTNER_PAGE_SIZE),
  });
  if (q) params.set('q', q);
  if (q && termCountries.length) params.set('qCountry', termCountries.join(','));
  if (countries.length) params.set('country', countries.join(','));
  if (period) params.set('period', period);
  if (noOpenRequest) params.set('openRequest', 'NONE');
  return searchCompaniesPage(params.toString());
};

const companyFacetPageSchema = companyPageSchema.extend({ facets: companyFacetsSchema });
/** Counts every connected partner by verification and every requestable one by country, whatever the page. */
export const getRequestPartnerFacets = async () => {
  const params = new URLSearchParams({ ...REQUEST_PARTNERS, facets: 'country,identifier', page: '0', pageSize: '1' });
  return (await apiRequest(`/companies/search?${params}`, { schema: companyFacetPageSchema })).facets;
};
