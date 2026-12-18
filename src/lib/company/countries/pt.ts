import { weightedSum } from '@/lib/company/checksum';
import { euVatRule } from '@/lib/company/eu';

export const pt = euVatRule(
  'PT',
  /^PT[1-9]\d{8}$/,
  'PT100000001',
  (v) => ((11 - (weightedSum(v.slice(2, -1), [9, 8, 7, 6, 5, 4, 3, 2]) % 11)) % 11) % 10 === Number(v.at(-1)),
);
