import { z, type ZodType } from 'zod';

/** Builds the shared paginated response schema for a supplied row schema. */
export const pageSchema = <T extends ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    total: z.number(),
    page: z.number(),
    pageSize: z.number(),
    counts: z.record(z.string(), z.number()).default({}),
    tab: z.string().nullable().default(null),
    focusTab: z.string().nullable().default(null),
  });
/** Paginated API result carrying rows and the total for the active view. */
export type Page<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  counts: Record<string, number>;
  tab: string | null;
  focusTab: string | null;
};
