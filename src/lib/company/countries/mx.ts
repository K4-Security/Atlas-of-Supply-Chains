import { compact } from '@/lib/company/normalize';
import { shape, type BusinessNumberRule } from '@/lib/company/rule';

/** Company RFC: 3 letters + YYMMDD + 3-character homoclave; the date must exist (check character unconfirmed, not checked) */
const validDate = (v: string) => {
  const [y, m, d] = [Number(v.slice(3, 5)), Number(v.slice(5, 7)), Number(v.slice(7, 9))];
  const date = new Date(Date.UTC(2000 + y, m - 1, d));
  return date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
};

export const mx: BusinessNumberRule = {
  example: 'ABC010101AB1',
  normalize: compact,
  issue: shape(/^[A-ZÑ&]{3}\d{6}[A-Z0-9]{2}[0-9A]$/, validDate),
  source: null,
};
