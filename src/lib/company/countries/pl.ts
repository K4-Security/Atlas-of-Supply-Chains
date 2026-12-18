import { weightedSum } from '@/lib/company/checksum';
import { euVatRule } from '@/lib/company/eu';

export const pl = euVatRule(
  'PL',
  /^PL\d{10}$/,
  'PL0000000001',
  (v) => weightedSum(v.slice(2, -1), [6, 5, 7, 2, 3, 4, 5, 6, 7]) % 11 === Number(v.at(-1)),
);
