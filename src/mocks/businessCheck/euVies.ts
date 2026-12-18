import { outcome, type CheckOutcome, type CountryCheck } from './types';

// TODO(demo): Demo-only VIES rule (trailing 0 → not registered); production calls VIES.
const demoCheck = (vatNumber: string): CheckOutcome =>
  outcome(vatNumber.endsWith('0') ? 'MISMATCH' : 'VERIFIED', { source: 'VIES', demo: true });

/** Simulates a VIES response. A normalized VAT number ending in 0 returns a mismatch. */
export const euViesCheck: CountryCheck = async ({ number }) => demoCheck(number.slice(2));
