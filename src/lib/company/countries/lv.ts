import { calendarDate, weightedSum } from '@/lib/company/checksum';
import { euVatRule } from '@/lib/company/eu';

const check = (v: string) => {
  const number = v.slice(2);
  if (number[0] > '3') {
    return weightedSum(number, [9, 1, 4, 8, 3, 10, 2, 5, 7, 6, 1]) % 11 === 3;
  }
  const year = 1800 + Number(number[6]) * 100 + Number(number.slice(4, 6));
  const dateValid = calendarDate(year, Number(number.slice(2, 4)), Number(number.slice(0, 2)));
  return (
    (number.startsWith('32') || (Number(number[6]) < 3 && dateValid)) &&
    ((1 + weightedSum(number.slice(0, -1), [10, 5, 8, 4, 2, 1, 6, 3, 7, 9])) % 11) % 10 === Number(number.at(-1))
  );
};

export const lv = euVatRule('LV', /^LV\d{11}$/, 'LV40000000001', check);
