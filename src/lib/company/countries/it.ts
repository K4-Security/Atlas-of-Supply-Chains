import { luhn } from '@/lib/company/checksum';
import { euVatRule } from '@/lib/company/eu';

export const it = euVatRule('IT', /^IT\d{11}$/, 'IT00000000001', (v) =>
  luhn(v.slice(2)));
