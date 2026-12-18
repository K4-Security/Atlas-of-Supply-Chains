import { calendarDate, weightedSum } from '@/lib/company/checksum';
import { euVatRule } from '@/lib/company/eu';

const check = (v: string) => {
  const body = v.slice(2, -1);
  const digit = Number(v.at(-1));
  if (body.length === 8) {
    const first = weightedSum(body, [1, 2, 3, 4, 5, 6, 7, 8]) % 11;
    return digit === (first === 10 ? (weightedSum(body, [3, 4, 5, 6, 7, 8, 9, 10]) % 11) % 10 : first);
  }

  const month = Number(body.slice(2, 4));
  const year = Number(body.slice(0, 2)) + (month > 40 ? 2000 : month > 20 ? 1800 : 1900);
  const day = Number(body.slice(4, 6));
  return (
    digit === weightedSum(body, [21, 19, 17, 13, 11, 9, 7, 3, 1]) % 10 ||
    digit === (11 - (weightedSum(body, [4, 3, 2, 7, 6, 5, 4, 3, 2]) % 11)) % 11 ||
    (calendarDate(year, month > 40 ? month - 40 : month > 20 ? month - 20 : month, day) &&
      digit === (weightedSum(body, [2, 4, 8, 5, 10, 9, 7, 3, 6]) % 11) % 10)
  );
};

export const bg = euVatRule('BG', /^BG\d{9,10}$/, 'BG000000001', check);
