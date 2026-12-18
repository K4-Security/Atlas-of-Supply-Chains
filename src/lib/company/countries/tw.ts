import { digitsOf } from '@/lib/company/checksum';
import { onlyDigits } from '@/lib/company/normalize';
import { shape, type BusinessNumberRule } from '@/lib/company/rule';

const WEIGHTS = [1, 2, 1, 2, 1, 2, 4, 1];

/** Unified business number: digit sums of the weighted digits divide by 5; a 7th digit of 7 counts as 1 or 0 (MOF) */
const check = (v: string) => {
  const sums = digitsOf(v).map((d, i) => {
    const p = d * WEIGHTS[i];
    return Math.floor(p / 10) + (p % 10);
  });
  const total = sums.reduce((a, b) => a + b, 0);
  return total % 5 === 0 || (v[6] === '7' && (total - sums[6] + 1) % 5 === 0);
};

export const tw: BusinessNumberRule = {
  example: '12345678',
  normalize: onlyDigits,
  issue: shape(/^\d{8}$/, check),
  source: null,
};
