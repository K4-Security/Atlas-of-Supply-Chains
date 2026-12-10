import { weightedSum } from '@/lib/company/checksum';
import { euVatRule } from '@/lib/company/eu';

const LETTERS = 'WABCDEFGHIJKLMNOPQRSTUV';
const check = (v: string) => {
  const number = v.slice(2);
  const legacy = /[A-Z+*]/.test(number[1]);
  const digits = legacy ? '0' + number.slice(2, 7) + number[0] : number.slice(0, 7);
  const suffix = number[8] ?? 'W';
  const total = weightedSum(digits, [8, 7, 6, 5, 4, 3, 2]) + 9 * LETTERS.indexOf(suffix);
  return LETTERS[total % 23] === number[7];
};

export const ie = euVatRule('IE', /^IE(?:\d{7}[A-W]{1,2}|\d[A-Z+*]\d{5}[A-W])$/, 'IE0000000A', check);
