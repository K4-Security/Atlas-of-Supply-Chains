import { weightedSum } from '@/lib/company/checksum';
import { euVatRule } from '@/lib/company/eu';

export const dk = euVatRule(
  'DK',
  /^DK[1-9]\d{7}$/,
  'DK10000008',
  (v) => weightedSum(v.slice(2), [2, 7, 6, 5, 4, 3, 2, 1]) % 11 === 0,
);
