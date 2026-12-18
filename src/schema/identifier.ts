import { z } from 'zod';

import {
  IDENTITY_VALIDITY,
  IDENTIFIER_ITEM,
  IDENTIFIER_ITEM_RESULT,
  IDENTIFIER_RUN_STATUS,
  IDENTIFIER_STATUS,
  IDENTIFIER_TRIGGER,
  type IdentifierItem,
} from '@/constants/identifier';

export const identifierItemSchema = z.object({
  item: z.enum(IDENTIFIER_ITEM),
  value: z.string().nullable(),
  result: z.enum(IDENTIFIER_ITEM_RESULT),
  reason: z.string().nullable(),
  expiresAt: z.string().nullable().default(null),
  /** Uploaded vLEI credential file name; null for other types. */
  fileName: z.string().nullable().default(null),
});
export type IdentifierItemState = z.infer<typeof identifierItemSchema>;

export const identifierRunSchema = z.object({
  id: z.string(),
  trigger: z.enum(IDENTIFIER_TRIGGER),
  items: z.array(z.enum(IDENTIFIER_ITEM)),
  status: z.enum(IDENTIFIER_RUN_STATUS),
  failed: z.array(z.object({ item: z.enum(IDENTIFIER_ITEM), reason: z.string() })),
  requestedAt: z.string(),
  settledAt: z.string().nullable(),
});
export type IdentifierRun = z.infer<typeof identifierRunSchema>;

export const identifierResultSchema = z.object({
  status: z.enum(IDENTIFIER_STATUS),
  validity: z.enum(IDENTITY_VALIDITY).nullable().default(null),
  items: z.array(identifierItemSchema),
  autoConnection: z.object({ companyId: z.string(), companyName: z.string() }).nullable(),
  history: z.array(identifierRunSchema).default([]),
});
export type IdentifierResult = z.infer<typeof identifierResultSchema>;

export type UpdateIdentifierItemInput = { item: IdentifierItem; value: string };
/** Verification scope. Omitting the item selects all supported identifiers. */
export type IdentifierRecheckInput = { item?: IdentifierItem };
/** PUT /companies/me/identifiers/items/VLEI: the credential is checked against the registered LEI. */
export type VleiSaveInput = { credential: string; fileName?: string };

export const identifierValueSchema = z.string().trim().min(1, 'validation.required');

/** Input format only (LEI: 20 letters or digits, DID: did:<method>:<id>, GLN: 13 digits); whether the value is real is up to verification. */
export const IDENTIFIER_FORMAT: Partial<Record<IdentifierItem, RegExp>> = {
  LEI: /^[A-Z0-9]{20}$/,
  DID: /^did:[a-z0-9]+:\S+$/,
  GLN: /^\d{13}$/,
};
/** Builds a rule for the selected identifier format before verification. */
export const identifierValueSchemaFor = (item: IdentifierItem) => {
  const format = IDENTIFIER_FORMAT[item];
  const value = item === 'LEI' ? identifierValueSchema.transform((v) => v.toUpperCase()) : identifierValueSchema;
  return format ? value.refine((v) => v === '' || format.test(v), `identifier.format.${item}`) : value;
};

export const identifierCheckSchema = z.object({ result: z.enum(['PASSED', 'FAILED']), reason: z.string().nullable() });
export type IdentifierCheck = z.infer<typeof identifierCheckSchema>;

export const VLEI_MAX = 65536;
