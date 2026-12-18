import { weightedSum } from '@/lib/company/checksum';
import { euVatRule } from '@/lib/company/eu';

export const ee = euVatRule(
  'EE',
  /^EE\d{9}$/,
  'EE000000001',
  (v) => weightedSum(v.slice(2), [3, 7, 1, 3, 7, 1, 3, 7, 1]) % 10 === 0,
);
