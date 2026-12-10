import { businessNumberRule, type BusinessCheckSource } from '@/lib/company/businessNumber';

import { euViesCheck } from './euVies';
import { krNtsCheck } from './krNts';
import { outcome, type CheckInput, type CheckOutcome, type CountryCheck } from './types';

export type { CheckInput, CheckOutcome } from './types';

const CHECKS: Record<BusinessCheckSource, CountryCheck> = { NTS: krNtsCheck, VIES: euViesCheck };

/** Validates the normalized registration number and invokes a country-specific simulated check when available. */
export const checkCompanyNumber = async (input: CheckInput): Promise<CheckOutcome> => {
  const rule = businessNumberRule(input.country);
  if (!rule) return outcome('UNAVAILABLE');
  const number = rule.normalize(input.number);
  const reason = rule.issue(number);
  if (reason) return outcome('MISMATCH', { reason, source: rule.source });
  if (!rule.source) return outcome('UNAVAILABLE');
  return CHECKS[rule.source]({ ...input, number });
};
