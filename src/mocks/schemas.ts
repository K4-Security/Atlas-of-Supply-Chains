// Keep server-side request validation separate from the schemas the UI uses to construct requests.
import { z } from 'zod';

import { DISCLOSURE, CONNECTION_TYPE } from '@/constants/connection';
import { businessNumberIssue, COMPANY_MAX } from '@/constants/company';
import type { DashboardPeriod } from '@/constants/dashboard';
import { IDENTIFIER_ITEM } from '@/constants/identifier';
import { lettersToNumbers, mod97 } from '@/lib/company/checksum';
import { businessNumberIssueFor } from '@/lib/company/businessNumber';
import { referenceStatus, type ReferenceStatus } from '@/lib/dashboard';
import { parseCredential } from '@/lib/identifier/vlei';
import { VLEI_MAX } from '@/schema/identifier';
import { optionalText, requiredText } from '@/shared/lib/schema';

export const loginBody = z.object({ email: z.string().min(1), password: z.string().min(1) });

const companyFields = z.object({
  name: requiredText(COMPANY_MAX.name),
  businessNumber: requiredText(COMPANY_MAX.businessNumber),
  country: optionalText(2),
  address: optionalText(COMPANY_MAX.address),
  addressDetail: optionalText(COMPANY_MAX.addressDetail),
  representativeName: optionalText(COMPANY_MAX.representativeName),
  openingDate: z.string().trim().regex(/^(\d{8})?$/).optional(),
  lei: optionalText(COMPANY_MAX.lei),
  did: optionalText(COMPANY_MAX.did),
  gln: optionalText(COMPANY_MAX.gln),
});
const numberValid = (b: { country?: string; businessNumber: string }) =>
  !b.businessNumber || !b.country || businessNumberIssueFor(b.country, b.businessNumber) === null;

export const companyInfoBody = companyFields
  .extend({ businessNumber: z.string().trim().max(30) })
  .refine(numberValid, { path: ['businessNumber'] });

export const businessCheckBody = z.object({
  businessNumber: z.string().refine((v) => /^\d{10}$/.test(v) && businessNumberIssue(v) === null),
  representativeName: requiredText(60),
  openingDate: z.string().regex(/^\d{8}$/),
  companyName: optionalText(100),
});

export const companyNumberCheckBody = z.object({
  country: z.string().regex(/^[A-Z]{2}$/),
  number: requiredText(COMPANY_MAX.businessNumber),
  representativeName: optionalText(COMPANY_MAX.representativeName),
  openingDate: z.string().regex(/^(\d{8})?$/).optional(),
});

export const disclosureBody = z.object({ disclosure: z.enum(DISCLOSURE) });
export const connectionAcceptBody = z.object({ disclosure: z.enum(DISCLOSURE).optional() });
export const connectionResubmitBody = z
  .object({
    type: z.enum(CONNECTION_TYPE),
    otherType: optionalText(50),
    message: optionalText(1000),
  })
  .refine((b) => b.type !== 'OTHER' || Boolean(b.otherType), { path: ['otherType'] });

export const identifierItemBody = z.object({ value: requiredText(200) });
export const identifierRecheckBody = z.object({ item: z.enum(IDENTIFIER_ITEM).optional() });
export const vleiCheckBody = z.object({ credential: z.string().min(1).max(VLEI_MAX), lei: z.string().max(20).optional() });
export const vleiSaveBody = z.object({ credential: z.string().min(1).max(VLEI_MAX), fileName: z.string().max(255).optional() });

/** Checks the local LEI format and checksum before a mock request proceeds. */
export const isValidLei = (value: string) =>
  /^[A-Z0-9]{18}[0-9]{2}$/.test(value) && Number(value.slice(-2)) === 98 - mod97(lettersToNumbers(value.slice(0, 18)) + '00');

/** Reasons a vLEI credential fails; the Go verifier returns the same codes. */
export type VleiReason = 'VLEI_INVALID_FORMAT' | 'VLEI_SIGNATURE_INVALID' | 'VLEI_LEI_MISMATCH' | 'VLEI_REVOKED' | 'VLEI_EXPIRED';

/** The LEI in the ACDC attribute block ("a"), or a top-level "LEI" field; uppercased, "" when there is none. */
export const credentialLei = (credential: string) => {
  const parsed = parseCredential(credential);
  if (!parsed) return '';
  const attributes = parsed.a;
  const fromBlock = typeof attributes === 'object' && attributes !== null ? (attributes as Record<string, unknown>).LEI : undefined;
  const value = typeof fromBlock === 'string' ? fromBlock : typeof parsed.LEI === 'string' ? parsed.LEI : '';
  return value.trim().toUpperCase();
};

/** Returns a demo rejection reason or null after checking credential shape and the supplied LEI.
 * Signature, issuer-chain and revocation checks require a real verifier. */
export const demoVleiReason = (credential: string, lei?: string): VleiReason | null => {
  if (credential.length > VLEI_MAX || !parseCredential(credential)) return 'VLEI_INVALID_FORMAT';
  const inCredential = credentialLei(credential);
  if (lei?.trim() && inCredential && inCredential !== lei.trim().toUpperCase()) return 'VLEI_LEI_MISMATCH';
  return null;
};

/** Simulates an unreachable link for values containing `404` or `dead`. Makes no network request. */
export const linkCheck = (url: string): 'LINK_UNREACHABLE' | null => (/404|dead/i.test(url) ? 'LINK_UNREACHABLE' : null);

export const PERIOD_MONTHS: Record<DashboardPeriod, number> = { '6m': 6, '3m': 3, '1m': 1 };

/** Counts request records under the same outcome rules as the dashboard. */
export const countReferenceStatus = (requests: Parameters<typeof referenceStatus>[0][]) => {
  const byStatus: Record<ReferenceStatus, number> = { APPROVED: 0, PENDING: 0, REJECTED: 0 };
  for (const req of requests) byStatus[referenceStatus(req)] += 1;
  return { total: requests.length, byStatus };
};
