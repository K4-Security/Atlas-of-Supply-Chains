import { compact } from '@/lib/company/normalize';
import { shape, type BusinessNumberRule } from '@/lib/company/rule';

const CHARS = '0123456789ABCDEFGHJKLMNPQRTUWXY';
const WEIGHTS = [1, 3, 9, 27, 19, 26, 16, 17, 20, 29, 25, 13, 8, 24, 10, 30, 28];

/** Unified social credit code check character (GB 32100-2015, mod 31) */
const check = (v: string) => {
  const sum = [...v.slice(0, 17)].reduce((acc, c, i) => acc + CHARS.indexOf(c) * WEIGHTS[i], 0);
  return CHARS[(31 - (sum % 31)) % 31] === v[17];
};

export const cn: BusinessNumberRule = {
  example: '91110000ABCDEFGH12',
  normalize: compact,
  issue: shape(/^[0-9A-HJ-NP-RTUW-Y]{18}$/, check),
  source: null,
};
