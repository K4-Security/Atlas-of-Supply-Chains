import { z } from 'zod';

import { SUPPLY_STATUS } from '@/constants/connection';
import { IDENTITY_VALIDITY, IDENTIFIER_STATUS } from '@/constants/identifier';

import {
  DATA_METHOD,
  DATA_STATUS,
  EXTENSION_STATUS,
  ITEM_NAME_MAX,
  isHttpsLink,
  LINK_MAX,
  REQUEST_ITEMS_MAX,
  REQUEST_STATUS,
  SAMPLE_DATA_ITEMS,
} from '@/constants/onboarding';
import { itemKey } from '@/lib/onboarding/itemKey';
import { optionalLongText, requiredLongText } from '@/shared/lib/schema';

export { DATA_METHOD };

export const dataItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  sampleCode: z.enum(SAMPLE_DATA_ITEMS).nullable(),
  guideUrl: z.string().nullable().default(null),
  required: z.boolean(),
  status: z.enum(DATA_STATUS),
  method: z.enum(DATA_METHOD).nullable(),
  value: z.string().nullable(),
  reason: z.string().nullable(),
  updatedAt: z.string().nullable(),
  resubmissionCount: z.number(),
});
export type DataItem = z.infer<typeof dataItemSchema>;

export const dataRequestSchema = z.object({
  id: z.string(),
  company: z.object({
    id: z.string(),
    name: z.string(),
    did: z.string().nullable(),
    identifierStatus: z.enum(IDENTIFIER_STATUS),
    validity: z.enum(IDENTITY_VALIDITY).nullable().default(null),
    withdrawn: z.boolean().default(false),
  }),
  supplyStatus: z.enum(SUPPLY_STATUS),
  message: z.string().nullable(),
  createdAt: z.string(),
  dueDate: z.string(),
  status: z.enum(REQUEST_STATUS),
  approvedAt: z.string().nullable(),
  cancelledAt: z.string().nullable(),
  submittedAt: z.string().nullable(),
  returned: z.object({ reason: z.string(), at: z.string() }).nullable().default(null),
  items: z.array(dataItemSchema),
  extension: z
    .object({
      until: z.string(),
      reason: z.string(),
      status: z.enum(EXTENSION_STATUS),
      requestedAt: z.string(),
      decidedAt: z.string().nullable(),
      rejectReason: z.string().nullable(),
    })
    .nullable(),
  canRequestExtension: z.boolean(),
});
export type DataRequest = z.infer<typeof dataRequestSchema>;

export type CreateDataRequestInput = DataRequestBody;

export type SubmitDataItemInput = DataSubmitBody & { requestId: string; itemId: string };
export type UpdateDataRequestInput = DataRequestUpdateBody & { requestId: string };
export type ReturnDataRequestInput = DataReturnBody & { requestId: string };
export type RequestExtensionInput = ExtensionRequestBody & { requestId: string };
export type RejectExtensionInput = ExtensionRejectBody & { requestId: string };

const linkText = z
  .string()
  .trim()
  .refine((v) => v.length <= LINK_MAX && isHttpsLink(v));
const requestItems = z
  .array(
    z.strictObject({
      name: requiredLongText(ITEM_NAME_MAX),
      sampleCode: z.enum(SAMPLE_DATA_ITEMS).optional(),
      guideUrl: linkText.optional(),
      required: z.boolean(),
    }),
  )
  .min(1)
  .max(REQUEST_ITEMS_MAX)
  .refine((items) => new Set(items.map(itemKey)).size === items.length);
const dueDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const dataRequestBody = z.strictObject({
  supplierId: z.string().min(1),
  items: requestItems,
  dueDate,
  message: optionalLongText(1000),
});
export const dataRequestUpdateBody = z
  .strictObject({ items: requestItems.optional(), dueDate: dueDate.optional(), message: optionalLongText(1000) })
  .refine((b) => b.items !== undefined || b.dueDate !== undefined || b.message !== undefined);
export const dataReturnBody = z.strictObject({ reason: requiredLongText(200) });
export const dataSubmitBody = z.strictObject({ method: z.enum(DATA_METHOD), value: linkText });

export const extensionRequestBody = z.strictObject({
  until: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: requiredLongText(200),
});
export const extensionRejectBody = z.strictObject({ reason: optionalLongText(200) });
export type DataRequestBody = z.input<typeof dataRequestBody>;
export type DataSubmitBody = z.input<typeof dataSubmitBody>;
export type DataRequestUpdateBody = z.input<typeof dataRequestUpdateBody>;
export type DataReturnBody = z.input<typeof dataReturnBody>;
export type ExtensionRequestBody = z.input<typeof extensionRequestBody>;
export type ExtensionRejectBody = z.input<typeof extensionRejectBody>;
