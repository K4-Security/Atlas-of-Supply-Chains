import type { ActiveIdentifierItem } from '@/constants/identifier';

/** The getting-started steps in order; a company can only connect once verified, and only request data once connected. */
export const GUIDE_STEPS = ['verify', 'connect', 'request'] as const;
export type GuideStep = (typeof GUIDE_STEPS)[number];

/** The hints the guide shows on a step's own screen, one at a time; each closes on its own. */
export type GuideHintId = 'add' | 'verify' | 'search' | 'result' | 'review' | 'request';

/** Page elements a hint can point at, each marked with guideTarget(); nothing inside a dialog is one. */
export type GuideTargetId =
  | 'company-search'
  | 'company-results'
  | 'review-connection'
  | 'request-data'
  | `company-detail-${string}`
  | `${'add' | 'verify'}-${ActiveIdentifierItem}`;

export const companyDetailTarget = (companyId: string): GuideTargetId => `company-detail-${companyId}`;
export const identifierTarget = (kind: 'add' | 'verify', item: ActiveIdentifierItem): GuideTargetId =>
  `${kind}-${item}`;
