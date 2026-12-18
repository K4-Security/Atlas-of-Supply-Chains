import { einFormat } from '@/lib/company/normalize';
import { shape, type BusinessNumberRule } from '@/lib/company/rule';

/** EIN prefixes the IRS never assigns (IRS "How EINs are assigned and valid EIN prefixes") */
const INVALID_PREFIXES = new Set([
  '00',
  '07',
  '08',
  '09',
  '17',
  '18',
  '19',
  '28',
  '29',
  '49',
  '69',
  '70',
  '78',
  '79',
  '89',
  '96',
  '97',
]);

const assignablePrefix = (v: string) => !INVALID_PREFIXES.has(v.slice(0, 2));

export const us: BusinessNumberRule = {
  example: '12-3456789',
  normalize: einFormat,
  issue: shape(/^\d{2}-\d{7}$/, assignablePrefix),
  source: null,
};
