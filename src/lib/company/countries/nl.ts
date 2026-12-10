import { digitsOf, lettersToNumbers, mod97 } from '@/lib/company/checksum';
import { euVatRule } from '@/lib/company/eu';

/** Current rule: mod 97 of the whole id with letters as numbers is 1 */
const mod97Check = (v: string) => mod97(lettersToNumbers(v)) === 1;

/** Older rule: weights 9…2 on the first 8 digits, mod 11 is the 9th digit */
const elevenTest = (v: string) => {
  const d = digitsOf(v.slice(2, 11));
  return d.slice(0, 8).reduce((acc, n, i) => acc + n * (9 - i), 0) % 11 === d[8];
};

/** btw-id: NL + 9 digits + B + 2 digits, valid by either rule */
export const nl = euVatRule('NL', /^NL\d{9}B\d{2}$/, 'NL123456789B01', (v) => mod97Check(v) || elevenTest(v));
