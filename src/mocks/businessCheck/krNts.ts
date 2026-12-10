import { BUSINESS_EXAMPLE } from '@/constants/company';

import { outcome, type CheckOutcome, type CountryCheck } from './types';

const demoCheck = (number: string, representativeName: string): CheckOutcome => {
  if (representativeName.includes('불일치')) return outcome('MISMATCH', { source: 'NTS', demo: true });
  if (number.endsWith('0')) return outcome('CLOSED', { source: 'NTS', demo: true, status: '폐업자', statusCode: '03', closedAt: '20250101' });
  return outcome('VERIFIED', { source: 'NTS', demo: true, status: '계속사업자', statusCode: '01' });
};

const isExample = (number: string, representativeName: string, openingDate: string) =>
  number === BUSINESS_EXAMPLE.businessNumber && representativeName === BUSINESS_EXAMPLE.representativeName && openingDate === BUSINESS_EXAMPLE.openingDate.replace(/-/g, '');

/** Simulates an NTS check. Except for the sample registration, the Korean mismatch marker and a trailing 0 select failure states. */
export const krNtsCheck: CountryCheck = async ({ number, representativeName = '', openingDate = '' }) => {
  const name = representativeName.trim();
  if (isExample(number, name, openingDate)) return outcome('VERIFIED', { source: 'NTS', demo: true, status: '계속사업자', statusCode: '01' });
  return demoCheck(number, name);
};
