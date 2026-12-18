import { weightedSum } from '@/lib/company/checksum';
import { euVatRule } from '@/lib/company/eu';

export const mt = euVatRule(
  'MT',
  /^MT[1-9]\d{7}$/,
  'MT10000001',
  (v) => weightedSum(v.slice(2), [3, 4, 6, 7, 8, 9, 10, 1]) % 37 === 0,
);
