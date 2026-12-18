import { weightedSum } from '@/lib/company/checksum';
import { euVatRule } from '@/lib/company/eu';

export const fi = euVatRule(
  'FI',
  /^FI\d{8}$/,
  'FI00000001',
  (v) => weightedSum(v.slice(2), [7, 9, 10, 5, 8, 4, 2, 1]) % 11 === 0,
);
