import { luhn } from '@/lib/company/checksum';
import { euVatRule } from '@/lib/company/eu';

export const se = euVatRule('SE', /^SE\d{10}01$/, 'SE000000000101', (v) =>
  luhn(v.slice(2, -2)));
