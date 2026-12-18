import { mod97 } from '@/lib/company/checksum';
import { euVatRule } from '@/lib/company/eu';

export const be = euVatRule(
  'BE',
  /^BE[01]\d{9}$/,
  'BE0000000001',
  (v) => Number(v.slice(-2)) === 97 - mod97(v.slice(2, -2)),
);
