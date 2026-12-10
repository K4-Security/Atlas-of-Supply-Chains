import { euVatRule } from '@/lib/company/eu';
import { digitsOf } from '@/lib/company/checksum';

/** USt-IdNr: DE + 9 digits, the last one is ISO 7064 MOD 11,10 */
const check = (v: string) => {
  let product = 10;
  for (const d of digitsOf(v.slice(2, 10))) {
    const sum = (d + product) % 10 || 10;
    product = (2 * sum) % 11;
  }
  return (11 - product) % 10 === Number(v[10]);
};

export const de = euVatRule('DE', /^DE\d{9}$/, 'DE123456789', check);
