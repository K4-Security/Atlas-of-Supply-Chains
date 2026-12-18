// Keep server-side request validation separate from the schemas the UI uses to construct requests.
import { z, type ZodType } from 'zod';

import { DISCLOSURE, CONNECTION_TYPE } from '@/constants/connection';
import { businessNumberIssue, COMPANY_MAX } from '@/constants/company';
import type { DashboardPeriod } from '@/constants/dashboard';
import { IDENTIFIER_ITEM } from '@/constants/identifier';
import { lettersToNumbers, mod97 } from '@/lib/company/checksum';
import { referenceStatus, type ReferenceStatus } from '@/lib/dashboard';
import { parseCredential } from '@/lib/identifier/vlei';
import { signupBody } from '@/schema/auth';
import { chatMessageBody } from '@/schema/chat';
import { companyBodyFields, openingDateValid, registrationNumberValid } from '@/schema/company';
import { connectionRejectBody, connectionRequestBody } from '@/schema/connection';
import { VLEI_MAX } from '@/schema/identifier';
import { optionalText, requiredText } from '@/shared/lib/schema';

const dropNulls = (value: unknown): unknown => {
  if (value === null) return {};
  if (typeof value !== 'object' || Array.isArray(value)) return value;
  return Object.fromEntries(
    Object.entries(value).flatMap(([k, v]) => (v === null ? [] : [[k, typeof v === 'object' ? dropNulls(v) : v]])),
  );
};

/** Reads `null` as an omitted field, as the Go API does. Bodies that reject `null` (data requests, number check) skip this. */
const nullAsOmitted = <T>(schema: ZodType<T>) => z.preprocess(dropNulls, schema);

export const signupRequestBody = nullAsOmitted(signupBody);
export const connectionCreateBody = nullAsOmitted(connectionRequestBody);
export const connectionDeclineBody = nullAsOmitted(connectionRejectBody);
export const chatSendBody = nullAsOmitted(chatMessageBody);

export const loginBody = nullAsOmitted(z.strictObject({ email: z.string().min(1), password: z.string().min(1) }));

export const companyInfoBody = nullAsOmitted(
  companyBodyFields
    .omit({ lei: true, did: true, gln: true })
    .extend({
      openingDate: z
        .string()
        .trim()
        .regex(/^(\d{8})?$/)
        .optional(),
    })
    .refine(registrationNumberValid, { path: ['businessNumber'] })
    .refine(openingDateValid, { path: ['openingDate'] }),
);

export const businessCheckBody = nullAsOmitted(
  z.strictObject({
    businessNumber: z.string().refine((v) => /^\d{10}$/.test(v) && businessNumberIssue(v) === null),
    representativeName: requiredText(60),
    openingDate: z.string().regex(/^\d{8}$/),
    companyName: optionalText(100),
  }),
);

export const companyNumberCheckBody = z.strictObject({
  country: z.string().regex(/^[A-Z]{2}$/),
  number: requiredText(COMPANY_MAX.businessNumber),
  representativeName: optionalText(COMPANY_MAX.representativeName),
  openingDate: z
    .string()
    .regex(/^(\d{8})?$/)
    .optional(),
});

export const disclosureBody = nullAsOmitted(z.strictObject({ disclosure: z.enum(DISCLOSURE) }));
export const connectionAcceptBody = nullAsOmitted(z.strictObject({ disclosure: z.enum(DISCLOSURE).optional() }));
export const connectionResubmitBody = nullAsOmitted(
  z
    .strictObject({
      type: z.enum(CONNECTION_TYPE),
      otherType: optionalText(50),
      message: optionalText(1000),
    })
    .refine((b) => b.type !== 'OTHER' || Boolean(b.otherType), { path: ['otherType'] }),
);

export const identifierItemBody = nullAsOmitted(z.strictObject({ value: requiredText(200) }));
export const identifierRecheckBody = nullAsOmitted(z.strictObject({ item: z.enum(IDENTIFIER_ITEM).optional() }));
export const identifierCheckBody = nullAsOmitted(
  z.strictObject({ item: z.enum(['LEI', 'DID', 'GLN']), value: requiredText(200) }),
);

const credentialTooLong = (credential: string) => Buffer.byteLength(credential) > VLEI_MAX;
const credentialText = z
  .string()
  .min(1)
  .refine((v) => !credentialTooLong(v));
export const vleiCheckBody = nullAsOmitted(z.strictObject({ credential: credentialText, lei: z.string().optional() }));
export const vleiSaveBody = nullAsOmitted(
  z.strictObject({ credential: credentialText.refine((v) => v.trim() !== ''), fileName: optionalText(255) }),
);

/** Checks the local LEI format and checksum before a mock request proceeds. */
export const isValidLei = (value: string) =>
  /^[A-Z0-9]{18}[0-9]{2}$/.test(value) &&
  Number(value.slice(-2)) === 98 - mod97(lettersToNumbers(value.slice(0, 18)) + '00');

/** Reasons a vLEI credential fails; the Go verifier returns the same codes. */
export type VleiReason =
  | 'VLEI_INVALID_FORMAT'
  | 'VLEI_SIGNATURE_INVALID'
  | 'VLEI_LEI_MISMATCH'
  | 'VLEI_REVOKED'
  | 'VLEI_EXPIRED';

/** The LEI in the ACDC attribute block ("a"), or a top-level "LEI" field; uppercased, "" when there is none. */
export const credentialLei = (credential: string) => {
  const parsed = parseCredential(credential);
  if (!parsed) return '';
  const attributes = parsed.a;
  const fromBlock =
    typeof attributes === 'object' && attributes !== null ? (attributes as Record<string, unknown>).LEI : undefined;
  const value = typeof fromBlock === 'string' ? fromBlock : typeof parsed.LEI === 'string' ? parsed.LEI : '';
  return value.trim().toUpperCase();
};

/** Returns a demo rejection reason or null after checking credential shape and the supplied LEI.
 * Signature, issuer-chain and revocation checks require a real verifier. */
// TODO(demo): Demo-only vLEI check (shape and LEI); signatures and revocation need a real verifier.
export const demoVleiReason = (credential: string, lei?: string): VleiReason | null => {
  if (credentialTooLong(credential) || !parseCredential(credential)) return 'VLEI_INVALID_FORMAT';
  const inCredential = credentialLei(credential);
  if (lei?.trim() && inCredential && inCredential !== lei.trim().toUpperCase()) return 'VLEI_LEI_MISMATCH';
  return null;
};

/** Simulates an unreachable link for values containing `404` or `dead`. Makes no network request. */
export const linkCheck = (url: string): 'LINK_UNREACHABLE' | null =>
  /404|dead/i.test(url) ? 'LINK_UNREACHABLE' : null;

export const PERIOD_MONTHS: Record<DashboardPeriod, number> = { '6m': 6, '3m': 3, '1m': 1 };

/** Counts request records under the same outcome rules as the dashboard. */
export const countReferenceStatus = (requests: Parameters<typeof referenceStatus>[0][]) => {
  const byStatus: Record<ReferenceStatus, number> = { APPROVED: 0, PENDING: 0, REJECTED: 0 };
  for (const req of requests) byStatus[referenceStatus(req)] += 1;
  return { total: requests.length, byStatus };
};
