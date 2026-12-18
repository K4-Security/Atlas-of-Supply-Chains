import { weightedSum } from '@/lib/company/checksum';
import { euVatRule } from '@/lib/company/eu';

export const si = euVatRule(
  'SI',
  /^SI[1-9]\d{7}$/,
  'SI10000001',
  (v) => 11 - (weightedSum(v.slice(2, -1), [8, 7, 6, 5, 4, 3, 2]) % 11) === (v.at(-1) === '0' ? 10 : Number(v.at(-1))),
);
