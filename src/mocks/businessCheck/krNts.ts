import { BUSINESS_EXAMPLE } from '@/constants/company';

import { outcome, type CheckOutcome, type CountryCheck } from './types';

// TODO(demo): Demo-only NTS rules (trailing 0 → closed); production calls the NTS API.
const demoCheck = (number: string): CheckOutcome => {
  if (number.endsWith('0'))
    return outcome('CLOSED', { source: 'NTS', demo: true, status: '폐업자', statusCode: '03', closedAt: '20250101' });
  return outcome('VERIFIED', { source: 'NTS', demo: true, status: '계속사업자', statusCode: '01' });
};

// TODO(demo): The seeded K4SECURITY number ends in 0 but always verifies, as in the Go demo rules; remove before production.
const SEED_PARTNER_NUMBER = '3498701400';

const isExample = (number: string, representativeName: string, openingDate: string) =>
  number === SEED_PARTNER_NUMBER ||
  (number === BUSINESS_EXAMPLE.businessNumber &&
    representativeName === BUSINESS_EXAMPLE.representativeName &&
    openingDate === BUSINESS_EXAMPLE.openingDate.replace(/-/g, ''));

/** Simulates an NTS check. Except for the sample registration, a trailing 0 selects the closed state. */
export const krNtsCheck: CountryCheck = async ({ number, representativeName = '', openingDate = '' }) => {
  const name = representativeName.trim();
  if (isExample(number, name, openingDate))
    return outcome('VERIFIED', { source: 'NTS', demo: true, status: '계속사업자', statusCode: '01' });
  return demoCheck(number);
};
