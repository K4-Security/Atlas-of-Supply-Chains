import { taxCodeChars } from '@/lib/company/normalize';
import { shape, type BusinessNumberRule } from '@/lib/company/rule';

/** Tax code: 10 digits, branches add -NNN. The check digit rule is not officially published, so format only */
export const vn: BusinessNumberRule = {
  example: '0123456789',
  normalize: taxCodeChars,
  issue: shape(/^\d{10}(-\d{3})?$/),
  source: null,
};
