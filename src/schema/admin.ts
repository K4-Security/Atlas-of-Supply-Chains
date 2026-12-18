import { z } from 'zod';

import { DISCLOSURE } from '@/constants/connection';
import { DASHBOARD_PERIODS } from '@/constants/dashboard';
import { IDENTIFIER_STATUS, IDENTITY_VALIDITY } from '@/constants/identifier';

export const adminSessionSchema = z.object({
  kind: z.literal('admin'),
  admin: z.object({ id: z.string(), loginId: z.string() }),
});
export type AdminSession = z.infer<typeof adminSessionSchema>;

/** Pending connection requests a company sent or received, and its rejected requests. */
const requestCountsSchema = z.object({ sent: z.number(), received: z.number(), rejected: z.number() });

/** Company fields an operator may see; contact, business and identifier values are never sent. */
export const adminCompanySchema = z.object({
  id: z.string(),
  name: z.string(),
  country: z.string().nullable(),
  registeredAt: z.string().nullable(),
  disclosure: z.enum(DISCLOSURE).nullable(),
  requests: requestCountsSchema,
});
export type AdminCompany = z.infer<typeof adminCompanySchema>;

export const ADMIN_LINK_STATUS = ['CONNECTED', 'REQUESTED'] as const;
/** DATA_REQUEST: the customer asked the supplier for data. CONNECTION_REQUEST: inferred from who asked to connect. */
export const DIRECTION_BASIS = ['DATA_REQUEST', 'CONNECTION_REQUEST'] as const;
export type DirectionBasis = (typeof DIRECTION_BASIS)[number];

export const adminLinkSchema = z.object({
  id: z.string(),
  supplierId: z.string(),
  customerId: z.string(),
  status: z.enum(ADMIN_LINK_STATUS),
  directionBasis: z.enum(DIRECTION_BASIS),
  since: z.string(),
});
export type AdminLink = z.infer<typeof adminLinkSchema>;

export const adminDashboardSchema = z.object({
  generatedAt: z.string(),
  companies: z.array(adminCompanySchema),
  links: z.array(adminLinkSchema),
});
export type AdminDashboard = z.infer<typeof adminDashboardSchema>;

export const adminSummarySchema = z.object({
  generatedAt: z.string(),
  period: z.enum(DASHBOARD_PERIODS),
  totals: z.object({
    total: z.number(),
    connected: z.number(),
    isolated: z.number(),
    groups: z.number(),
    approvedLinks: z.number(),
    pendingRequests: z.number(),
  }),
  changes: z.object({ joined: z.number(), connected: z.number(), requested: z.number() }),
});
export type AdminSummary = z.infer<typeof adminSummarySchema>;

export const adminConnectionStatusSchema = z.enum(['CONNECTED', 'ISOLATED']);
export const adminSearchCriteriaSchema = z.object({
  name: z.string(),
  countries: z.array(z.string().regex(/^[A-Z]{2}$/)),
  connectionStatus: adminConnectionStatusSchema.optional(),
});
export type AdminSearchCriteria = z.infer<typeof adminSearchCriteriaSchema>;

export const adminSearchResultSchema = z.object({
  matchedIds: z.array(z.string()),
  partnerIds: z.array(z.string()),
});
export type AdminSearchResult = z.infer<typeof adminSearchResultSchema>;

export const ADMIN_HISTORY_STATUS = ['REQUESTED', 'CONNECTED', 'REJECTED', 'DISCONNECTED'] as const;

export const adminCompanyDetailSchema = adminCompanySchema.extend({
  identifierStatus: z.enum(IDENTIFIER_STATUS),
  validity: z.enum(IDENTITY_VALIDITY).nullable(),
  history: z.array(
    z.object({
      connectionId: z.string(),
      partnerId: z.string(),
      partnerName: z.string(),
      status: z.enum(ADMIN_HISTORY_STATUS),
      direction: z.enum(['SENT', 'RECEIVED']),
      at: z.string(),
    }),
  ),
});
export type AdminCompanyDetail = z.infer<typeof adminCompanyDetailSchema>;
