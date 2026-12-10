import { businessNumberCheckDigit, normalizeBusinessNumber } from '@/constants/company';
import { shape, type BusinessNumberRule } from '@/lib/company/rule';

export const kr: BusinessNumberRule = {
  example: '000-00-00000',
  normalize: normalizeBusinessNumber,
  issue: shape(/^\d{10}$/, (v) => businessNumberCheckDigit(v.slice(0, 9)) === Number(v[9])),
  source: 'NTS',
};
