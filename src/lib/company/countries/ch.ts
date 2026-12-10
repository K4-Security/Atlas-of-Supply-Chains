import { digitsOf } from '@/lib/company/checksum';
import { compact, uidFormat } from '@/lib/company/normalize';
import { shape, type BusinessNumberRule } from '@/lib/company/rule';

const WEIGHTS = [5, 4, 3, 2, 7, 6, 5, 4];

/** UID check digit (eCH-0097): 10 is never issued */
const check = (v: string) => {
  const sum = digitsOf(v.slice(3, 11)).reduce((acc, d, i) => acc + d * WEIGHTS[i], 0);
  const digit = (11 - (sum % 11)) % 11;
  return digit !== 10 && digit === Number(v[11]);
};

const uidShape = shape(/^CHE\d{9}$/, check);

/** The normalized value keeps its dots and hyphen, so the check runs on the compact form */
const issue = (v: string) => uidShape(compact(v));

export const ch: BusinessNumberRule = { example: 'CHE-123.456.789', normalize: uidFormat, issue, source: null };
