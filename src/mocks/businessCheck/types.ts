import type { BusinessCheckSource, BusinessNumberIssue } from '@/lib/company/businessNumber';
import type { NumberCheckResult } from '@/schema/company';

/** Common result of every country's check. KR: business registration authenticity (NTS); EU: VAT registration validity (VIES) */

export type CheckInput = { country: string; number: string; representativeName?: string; openingDate?: string };

/** Normalized mock outcome with optional provider details and a demo provenance flag. */
export type CheckOutcome = {
  result: NumberCheckResult;
  /** Format or check digit problem found before any call */
  reason: BusinessNumberIssue | null;
  source: BusinessCheckSource | null;
  /** true when the demo rule decided instead of the official source */
  demo: boolean;
  status: string | null;
  statusCode: string | null;
  closedAt: string | null;
  name: string | null;
};

export type CountryCheck = (input: CheckInput) => Promise<CheckOutcome>;

export const outcome = (result: NumberCheckResult, rest: Partial<CheckOutcome> = {}): CheckOutcome => ({
  result,
  reason: null,
  source: null,
  demo: false,
  status: null,
  statusCode: null,
  closedAt: null,
  name: null,
  ...rest,
});
