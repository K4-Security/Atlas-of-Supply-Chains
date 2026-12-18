import { weightedSum } from '@/lib/company/checksum';
import { euVatRule } from '@/lib/company/eu';

export const gr = euVatRule(
  'GR',
  /^EL\d{9}$/,
  'EL000000001',
  (v) => (weightedSum(v.slice(2, -1), [256, 128, 64, 32, 16, 8, 4, 2]) % 11) % 10 === Number(v.at(-1)),
);
