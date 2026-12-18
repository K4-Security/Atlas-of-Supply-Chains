import { z } from 'zod';

import { ROUTES, withQuery } from './routes';

export const LINK_TARGET = [
  'RECEIVED_CONNECTION',
  'SENT_CONNECTION',
  'IDENTIFIER_CHECK',
  'COMPANY',
  'PARTNER',
  'RECEIVED_DATA',
  'SENT_DATA',
] as const;
export type LinkTargetType = (typeof LINK_TARGET)[number];
/** Identifies an application destination with an optional focused item. */
export type LinkTarget = { type: LinkTargetType; id: string; itemId?: string | null };

export const linkTargetSchema = z.object({
  type: z.enum(LINK_TARGET),
  id: z.string(),
  itemId: z.string().nullable().optional(),
});

export const FOCUS_PARAM = { id: 'focus', item: 'item', tab: 'tab' } as const;

const TARGET_PATH: Record<LinkTargetType, string> = {
  RECEIVED_CONNECTION: ROUTES.connectionReceived,
  SENT_CONNECTION: ROUTES.connectionSent,
  IDENTIFIER_CHECK: ROUTES.myCompany,
  COMPANY: ROUTES.companySearch,
  PARTNER: ROUTES.companySearch,
  RECEIVED_DATA: ROUTES.dataReceived,
  SENT_DATA: ROUTES.dataRequest,
};

/** Builds a list URL filtered to a company and tab. */
export const companyListPath = (
  type: 'SENT_CONNECTION' | 'RECEIVED_CONNECTION' | 'SENT_DATA' | 'RECEIVED_DATA',
  companyId: string,
  tab: string,
) => withQuery(TARGET_PATH[type], { tab, company: companyId });

/** Resolves a notification target into a route and the appropriate focus parameters. */
export const linkTargetPath = (target: LinkTarget) => {
  const params: Record<string, string> = { [FOCUS_PARAM.id]: target.id };
  if (target.itemId) params[FOCUS_PARAM.item] = target.itemId;
  return withQuery(TARGET_PATH[target.type], params);
};
