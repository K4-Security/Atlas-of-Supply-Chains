import { weightedSum } from '@/lib/company/checksum';
import { euVatRule } from '@/lib/company/eu';

export const ro = euVatRule(
  'RO',
  /^RO[1-9]\d{1,9}$/,
  'RO11',
  (v) =>
    ((10 * weightedSum(v.slice(2, -1).padStart(9, '0'), [7, 5, 3, 2, 1, 7, 5, 3, 2])) % 11) % 10 === Number(v.at(-1)),
);
