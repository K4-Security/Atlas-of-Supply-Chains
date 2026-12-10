import { euVatRule } from '@/lib/company/eu';

export const lu = euVatRule('LU', /^LU\d{8}$/, 'LU00000001', (v) =>
  Number(v.slice(2, 8)) % 89 === Number(v.slice(-2)));
