import { z } from 'zod';

import { CONNECTION_DIRECTION, CONNECTION_TYPE, SUPPLY_STATUS } from '@/constants/connection';
import { IDENTITY_VALIDITY, IDENTIFIER_STATUS } from '@/constants/identifier';

export const NETWORK_SIDE = ['DOWN', 'UP'] as const;
export type NetworkSide = (typeof NETWORK_SIDE)[number];

export const networkNodeSchema = z.object({
  id: z.string(),
  name: z.string(),
  did: z.string().nullable(),
  country: z.string().nullable().default(null),
  side: z.enum(NETWORK_SIDE),
  tier: z.union([z.literal(1), z.literal(2)]),
  parentId: z.string(),
  identifierStatus: z.enum(IDENTIFIER_STATUS),
  validity: z.enum(IDENTITY_VALIDITY).nullable().default(null),
  status: z.enum(SUPPLY_STATUS),
  direct: z
    .object({
      connectionId: z.string(),
      status: z.enum(SUPPLY_STATUS),
      direction: z.enum(CONNECTION_DIRECTION),
      connectedAt: z.string().nullable(),
      type: z.enum(CONNECTION_TYPE).nullable(),
      disconnected: z.boolean(),
    })
    .nullable(),
  onboarding: z.object({ done: z.number(), total: z.number() }).nullable(),
  masked: z.boolean().default(false),
});
export type NetworkNode = z.infer<typeof networkNodeSchema>;

export const supplyNetworkSchema = z.object({
  me: z.object({ id: z.string(), name: z.string() }),
  nodes: z.array(networkNodeSchema),
  /** Present only for a text search. `nodes` then also holds the Tier 1 parents that matches hang from. */
  matchedIds: z.array(z.string()).optional(),
});
export type SupplyNetwork = z.infer<typeof supplyNetworkSchema>;
