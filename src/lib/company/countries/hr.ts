import { digitsOf } from '@/lib/company/checksum';
import { euVatRule } from '@/lib/company/eu';

const check = (v: string) => {
  const remainder = digitsOf(v.slice(2, -1)).reduce((state, digit) => (((state + digit) % 10 || 10) * 2) % 11, 10);
  return (11 - remainder) % 10 === Number(v.at(-1));
};

export const hr = euVatRule('HR', /^HR\d{11}$/, 'HR00000000001', check);
