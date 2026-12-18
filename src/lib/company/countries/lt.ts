import { digitsOf } from '@/lib/company/checksum';
import { euVatRule } from '@/lib/company/eu';

const check = (v: string) => {
  const digits = digitsOf(v.slice(2, -1));
  const first = digits.reduce((sum, digit, i) => sum + digit * ((i % 9) + 1), 0) % 11;
  const second = first === 10 ? digits.reduce((sum, digit, i) => sum + digit * (((i + 2) % 9) + 1), 0) % 11 : first;
  return second % 10 === Number(v.at(-1));
};

export const lt = euVatRule('LT', /^LT(?:\d{7}1\d|\d{10}1\d)$/, 'LT000000010', check);
