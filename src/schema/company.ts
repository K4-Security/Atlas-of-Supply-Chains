import { z } from 'zod';

import {
  CONNECTION_DIRECTION,
  CONNECTION_ROUTE,
  CONNECTION_STATUS,
  DISCLOSURE,
  PARTNER_RELATION,
} from '@/constants/connection';
import { DATA_REQUEST_DIRECTION, REQUEST_STAGE } from '@/constants/onboarding';
import { IDENTITY_VALIDITY, IDENTIFIER_DISPLAY, IDENTIFIER_STATUS } from '@/constants/identifier';

import { businessNumberIssueFor, businessNumberRule, normalizeFor } from '@/lib/company/businessNumber';
import { BUSINESS_CHECK_SOURCE, BUSINESS_NUMBER_ISSUE } from '@/lib/company/rule';
import {
  BUSINESS_CHECK_REQUIRED,
  businessNumberIssue,
  COMPANY_MAX,
  COMPANY_RELATION,
  formatBusinessNumber,
  normalizeBusinessNumber,
} from '@/constants/company';
import { dataRequestSchema } from '@/schema/onboarding';
import { optionalText, requiredText } from '@/shared/lib/schema';

export { formatBusinessNumber, normalizeBusinessNumber };

const registrationFields = z.object({
  name: z.string().trim().min(1, 'validation.required'),
  businessNumber: z.string().trim().min(1, 'validation.required'),
  country: z.string(),
  representativeName: z.string().trim(),
  openingDate: z.string(),
  address: z.string().trim(),
  addressDetail: z.string().trim(),
  lei: z.string().trim(),
  gln: z.string().trim().default(''),
  did: z.string().trim(),
});

/** Format message per country: Korea keeps its own texts, EU countries take a VAT number */
export const businessNumberMessage = (country: string, value: string) => {
  if (country === 'KR') return businessNumberIssue(value);
  const issue = businessNumberIssueFor(country, value);
  if (!issue) return null;
  const vat = businessNumberRule(country)?.source === 'VIES';
  if (issue === 'FORMAT') return vat ? 'validation.vatNumberFormat' : 'validation.businessNumberFormat';
  return vat ? 'validation.vatNumberInvalid' : 'validation.businessNumberInvalid';
};

const requireKoreanBusiness = (
  v: { country: string; businessNumber: string; representativeName: string; openingDate: string },
  ctx: z.RefinementCtx,
) => {
  const issue = v.businessNumber.trim() ? businessNumberMessage(v.country, v.businessNumber) : null;
  if (issue) ctx.addIssue({ code: 'custom', path: ['businessNumber'], message: issue });
  if (v.country !== 'KR' || !BUSINESS_CHECK_REQUIRED) return;
  if (!v.representativeName.trim())
    ctx.addIssue({ code: 'custom', path: ['representativeName'], message: 'validation.required' });
  if (!v.openingDate) ctx.addIssue({ code: 'custom', path: ['openingDate'], message: 'validation.required' });
};

export const companyDetailFields = registrationFields
  .pick({ country: true, representativeName: true, openingDate: true, address: true })
  .extend({ name: z.string().trim().min(1, 'validation.required'), businessNumber: z.string().trim() });
/** Adds the conditional Korean registration requirements to a schema refinement. */
export const requireKoreanBusinessNumber = requireKoreanBusiness;
export type CompanyDetailInput = z.infer<typeof companyDetailFields>;
export const companyCoreFields = registrationFields.pick({
  name: true,
  businessNumber: true,
  representativeName: true,
  openingDate: true,
  lei: true,
  did: true,
  gln: true,
});
export const requireBusinessCheck = (
  v: { businessNumber: string; representativeName: string; openingDate: string },
  ctx: z.RefinementCtx,
) => requireKoreanBusiness({ ...v, country: 'KR' }, ctx);
export const companyCoreSchema = companyCoreFields.superRefine(requireBusinessCheck);
export type CompanyCoreInput = z.infer<typeof companyCoreFields>;

export const EMPTY_COMPANY_CORE: CompanyCoreInput = {
  name: '',
  businessNumber: '',
  representativeName: '',
  openingDate: '',
  lei: '',
  did: '',
  gln: '',
};

/** Converts an API date to the form's date-input representation. */
export const toDateInput = (value: string | null | undefined) =>
  value && /^\d{8}$/.test(value) ? `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}` : '';

/** Normalizes the form's country-specific registration fields before sending them. */
export const toCompanyBody = <
  T extends { country: string; businessNumber: string; representativeName: string; openingDate: string },
>(
  input: T,
): T => {
  const korean = input.country === 'KR';
  return {
    ...input,
    businessNumber: input.businessNumber.trim() ? normalizeFor(input.country, input.businessNumber) : '',
    representativeName: korean ? input.representativeName : '',
    openingDate: korean ? input.openingDate.replace(/-/g, '') : '',
  };
};

export const BUSINESS_CHECK_RESULT = ['VERIFIED', 'CLOSED', 'MISMATCH', 'ERROR'] as const;
export type BusinessCheckResult = (typeof BUSINESS_CHECK_RESULT)[number];
export const businessCheckSchema = z.object({
  result: z.enum(BUSINESS_CHECK_RESULT),
  status: z.string().nullable(),
  statusCode: z.string().nullable(),
  closedAt: z.string().nullable(),
  demo: z.boolean(),
});
export type BusinessCheck = z.infer<typeof businessCheckSchema>;

export const NUMBER_CHECK_RESULT = ['VERIFIED', 'MISMATCH', 'CLOSED', 'UNAVAILABLE'] as const;
export type NumberCheckResult = (typeof NUMBER_CHECK_RESULT)[number];
export const numberCheckSchema = z.object({
  result: z.enum(NUMBER_CHECK_RESULT),
  reason: z.enum(BUSINESS_NUMBER_ISSUE).nullable(),
  source: z.enum(BUSINESS_CHECK_SOURCE).nullable(),
  demo: z.boolean(),
  name: z.string().nullable(),
});
export type NumberCheck = z.infer<typeof numberCheckSchema>;

export const inviteLinkSchema = z.object({ code: z.string() });

export const companyRelationSchema = z.object({
  relation: z.enum(COMPANY_RELATION),
  relationAt: z.string().nullable(),
  partnerRelation: z.enum(PARTNER_RELATION).nullable().default(null),
  direction: z.enum(CONNECTION_DIRECTION).nullable(),
  route: z.enum(CONNECTION_ROUTE).nullable(),
  connectionId: z.string().nullable(),
  disconnected: z.boolean(),
  data: z.object({
    sentOpen: z.number(),
    sentApproved: z.number(),
    receivedOpen: z.number(),
    sentOpenId: z.string().nullable(),
    receivedOpenId: z.string().nullable(),
    progress: z.object({ done: z.number(), total: z.number() }).nullable(),
    stage: z.enum(REQUEST_STAGE).nullable(),
  }),
});

export const searchCompanySchema = z
  .object({
    id: z.string(),
    name: z.string(),
    country: z.string().nullable(),
    lei: z.string().nullable(),
    did: z.string().nullable(),
    gln: z.string().nullable().default(null),
    identifierStatus: z.enum(IDENTIFIER_STATUS),
    validity: z.enum(IDENTITY_VALIDITY).nullable().default(null),
    businessVerified: z.boolean().default(false),
  })
  .extend(companyRelationSchema.shape);
export const companySearchSchema = z.object({ items: z.array(searchCompanySchema) });
export type SearchCompany = z.infer<typeof searchCompanySchema>;
/** Counts over every match, returned when the search asks for `facets=country,identifier`. */
export const companyFacetsSchema = z.object({
  country: z.record(z.string(), z.number()),
  identifier: z.partialRecord(z.enum(IDENTIFIER_DISPLAY), z.number()),
});
export type CompanyFacets = z.infer<typeof companyFacetsSchema>;

export const companyDetailSchema = searchCompanySchema.extend({
  businessNumber: z.string().nullable(),
  address: z.string().nullable(),
  /** Legal representative; null when not registered. Defaults to null for a server without the field. */
  representativeName: z.string().nullable().default(null),
  registeredAt: z.string(),
  identifierCheckedAt: z.string().nullable(),
  identifierNoticeAt: z.string().nullable(),
  connections: z.array(
    z.object({
      id: z.string(),
      direction: z.enum(CONNECTION_DIRECTION),
      status: z.enum(CONNECTION_STATUS),
      createdAt: z.string(),
      decidedAt: z.string().nullable(),
      disconnectedAt: z.string().nullable(),
      route: z.enum(CONNECTION_ROUTE),
    }),
  ),
  dataRequests: z.array(dataRequestSchema.extend({ direction: z.enum(DATA_REQUEST_DIRECTION) })),
});
export type CompanyDetail = z.infer<typeof companyDetailSchema>;

export const myCompanySchema = z.object({
  id: z.string(),
  name: z.string(),
  businessNumber: z.string().nullable(),
  country: z.string().nullable(),
  address: z.string().nullable(),
  addressDetail: z.string().nullable(),
  representativeName: z.string().nullable(),
  openingDate: z.string().nullable(),
  businessCheck: z
    .object({ result: z.enum(BUSINESS_CHECK_RESULT), status: z.string().nullable(), checkedAt: z.string() })
    .nullable(),
  lei: z.string().nullable(),
  gln: z.string().nullable().default(null),
  did: z.string().nullable(),
  identifierStatus: z.enum(IDENTIFIER_STATUS),
  disclosure: z.enum(DISCLOSURE).nullable().default(null),
  registeredAt: z.string(),
});
export type MyCompany = z.infer<typeof myCompanySchema>;

const companyInfoFields = registrationFields.pick({
  name: true,
  businessNumber: true,
  country: true,
  representativeName: true,
  openingDate: true,
  address: true,
  addressDetail: true,
});
export const companyInfoInputSchema = companyInfoFields.superRefine(requireKoreanBusiness);
export const companyInfoNoNumberSchema = companyInfoFields
  .extend({ businessNumber: z.string().trim() })
  .superRefine(requireKoreanBusiness);
export type CompanyInfoInput = z.infer<typeof companyInfoFields>;

export const companyBodyFields = z.strictObject({
  name: requiredText(COMPANY_MAX.name),
  businessNumber: z.string().trim().max(COMPANY_MAX.businessNumber).default(''),
  country: z
    .string()
    .trim()
    .regex(/^([A-Z]{2})?$/)
    .optional(),
  address: optionalText(COMPANY_MAX.address),
  addressDetail: optionalText(COMPANY_MAX.addressDetail),
  representativeName: optionalText(COMPANY_MAX.representativeName),
  openingDate: z.string().trim().optional(),
  lei: optionalText(COMPANY_MAX.lei),
  did: optionalText(COMPANY_MAX.did),
  gln: optionalText(COMPANY_MAX.gln),
});

/** A number needs its country; a Korean one must be complete as sent, without the trimming the form preview does. */
export const registrationNumberValid = ({ country, businessNumber }: { country?: string; businessNumber: string }) => {
  if (!businessNumber) return true;
  if (!country) return false;
  if (country === 'KR' && !/^\d{10}$/.test(businessNumber.replace(/-/g, ''))) return false;
  return businessNumberIssueFor(country, businessNumber) === null;
};

/** Only a Korean company keeps its opening date, so only that date must exist on the calendar. */
export const openingDateValid = ({ country, openingDate }: { country?: string; openingDate?: string }) => {
  if (country !== 'KR' || !openingDate) return true;
  if (!/^\d{8}$/.test(openingDate)) return false;
  const day = toDateInput(openingDate);
  const at = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(at.getTime()) && at.toISOString().slice(0, 10) === day;
};

export const signupCompanyBody = companyBodyFields
  .extend({ name: z.string().trim().max(COMPANY_MAX.name).default('') })
  .refine(registrationNumberValid, { path: ['businessNumber'] })
  .refine(openingDateValid, { path: ['openingDate'] });
