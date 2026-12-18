import { weightedSum } from '@/lib/company/checksum';
import { euVatRule } from '@/lib/company/eu';

export const hu = euVatRule(
  'HU',
  /^HU\d{8}$/,
  'HU00000001',
  (v) => weightedSum(v.slice(2), [9, 7, 3, 1, 9, 7, 3, 1]) % 10 === 0,
);
