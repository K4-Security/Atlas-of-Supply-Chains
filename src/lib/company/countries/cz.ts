import { czechSlovakBirthNumber, weightedSum } from '@/lib/company/checksum';
import { euVatRule } from '@/lib/company/eu';

const check = (v: string) => {
  const number = v.slice(2);
  const body = number.slice(0, -1);
  const digit = Number(number.at(-1));
  const weights = [8, 7, 6, 5, 4, 3, 2];
  if (number.length === 8) {
    const remainder = (11 - (weightedSum(body, weights) % 11)) % 11;
    return digit === (remainder || 1) % 10;
  }
  if (number.length === 9 && number.startsWith('6')) {
    const remainder = weightedSum(body.slice(1), weights) % 11;
    return digit === (18 - ((10 - remainder) % 11)) % 10;
  }

  return czechSlovakBirthNumber(number);
};

export const cz = euVatRule('CZ', /^CZ(?:[0-8]\d{7}|\d{9,10})$/, 'CZ00000002', check);
