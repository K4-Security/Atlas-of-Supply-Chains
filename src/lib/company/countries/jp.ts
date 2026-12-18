import { digitsOf } from '@/lib/company/checksum';
import { onlyDigits } from '@/lib/company/normalize';
import { shape, type BusinessNumberRule } from '@/lib/company/rule';

/** Corporate number: the first digit checks the other 12 (NTA, checkdigit.pdf) */
const check = (v: string) => {
  const sum = digitsOf(v.slice(1))
    .reverse()
    .reduce((acc, d, i) => acc + d * (i % 2 === 0 ? 1 : 2), 0);
  return 9 - (sum % 9) === Number(v[0]);
};

export const jp: BusinessNumberRule = {
  example: '1234567890123',
  normalize: onlyDigits,
  issue: shape(/^\d{13}$/, check),
  source: null,
};
