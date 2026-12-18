import { z } from 'zod';

import { IDENTITY_VALIDITY, IDENTIFIER_STATUS } from '@/constants/identifier';

import {
  CONNECTION_DIRECTION,
  CONNECTION_ROUTE,
  CONNECTION_TYPE,
  DISCLOSURE,
  PARTNER_RELATION,
  REJECTION_KIND,
  SUPPLY_STATUS,
} from '@/constants/connection';
import { optionalText, requiredText } from '@/shared/lib/schema';

export const companyRefSchema = z.object({
  id: z.string(),
  name: z.string(),
  did: z.string().nullable(),
  identifierStatus: z.enum(IDENTIFIER_STATUS),
  validity: z.enum(IDENTITY_VALIDITY).nullable().default(null),
  businessVerified: z.boolean().default(false),
});
export type CompanyRef = z.infer<typeof companyRefSchema>;

export const connectionRowSchema = z.object({
  id: z.string(),
  company: companyRefSchema,
  type: z.enum(CONNECTION_TYPE).nullable(),
  message: z.string().nullable(),
  otherType: z.string().nullable().optional(),
  resubmissionCount: z.number().int().nonnegative().optional(),
  createdAt: z.string(),
  status: z.enum(SUPPLY_STATUS),
  decidedAt: z.string().nullable(),
  decision: z.object({ kind: z.enum(REJECTION_KIND), reason: z.string(), message: z.string().nullable() }).nullable(),
  route: z.enum(CONNECTION_ROUTE),
  direction: z.enum(CONNECTION_DIRECTION),
  partnerRelation: z.enum(PARTNER_RELATION).nullable().default(null),
  disconnected: z.object({ at: z.string(), byUs: z.boolean() }).nullable(),
  canRevise: z.boolean().default(false),
  canRequestAgain: z.boolean().default(false),
});
export type ConnectionRow = z.infer<typeof connectionRowSchema>;

export const connectionRequestBody = z
  .strictObject({
    companyId: z.string().min(1),
    disclosure: z.enum(DISCLOSURE).optional(),
    type: z.enum(CONNECTION_TYPE),
    otherType: optionalText(50),
    message: optionalText(1000),
  })
  .refine((b) => b.type !== 'OTHER' || Boolean(b.otherType), { path: ['otherType'] });
export const connectionRejectBody = z
  .strictObject({ kind: z.enum(REJECTION_KIND), reason: requiredText(50), message: optionalText(1000) })
  .refine((b) => b.reason !== 'OTHER' || Boolean(b.message), { path: ['message'] });

export type ConnectionRequestBody = z.input<typeof connectionRequestBody>;
export type ConnectionRejectBody = z.input<typeof connectionRejectBody>;
