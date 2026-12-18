import { digitsOf } from '@/lib/company/checksum';
import { euVatRule } from '@/lib/company/eu';

const check = (v: string) => {
  const sum = digitsOf(v.slice(3, -1)).reduce((total, digit, i) => {
    const product = digit * ((i % 2) + 1);
    return total + (product > 9 ? product - 9 : product);
  }, 4);
  return (sum + Number(v.at(-1))) % 10 === 0;
};

export const at = euVatRule('AT', /^ATU\d{8}$/, 'ATU00000007', check);
