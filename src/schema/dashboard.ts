import { z } from 'zod';

import { DATA_STATUS } from '@/constants/onboarding';

import { KPI_KEYS, SUPPLY_OVERVIEW } from '@/constants/dashboard';
import { REFERENCE_STATUS } from '@/lib/dashboard';

const referenceSchema = z.object({ total: z.number(), byStatus: z.record(z.enum(REFERENCE_STATUS), z.number()) });
const progressSchema = z.object({
  done: z.number(),
  total: z.number(),
  byStatus: z.record(z.enum(DATA_STATUS), z.number()),
});

export const dashboardSummarySchema = z.object({
  supplyStatus: z.record(z.enum(SUPPLY_OVERVIEW), z.number()),
  kpi: z.record(z.enum(KPI_KEYS), z.object({ value: z.number(), change: z.number(), previous: z.number() })),
  progress: z.object({ sent: progressSchema, received: progressSchema }),
  references: z.object({ sent: referenceSchema, received: referenceSchema }),
  updatedAt: z.string(),
});
export type DashboardSummary = z.infer<typeof dashboardSummarySchema>;
