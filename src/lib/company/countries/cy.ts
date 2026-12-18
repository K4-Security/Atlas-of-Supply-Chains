import { digitsOf } from '@/lib/company/checksum';
import { euVatRule } from '@/lib/company/eu';

const check = (v: string) => {
  const oddWeights = [1, 0, 5, 7, 9, 13, 15, 17, 19, 21];
  const sum = digitsOf(v.slice(2, -1)).reduce((total, digit, i) => total + (i % 2 ? digit : oddWeights[digit]), 0);
  return v.charCodeAt(v.length - 1) === 65 + (sum % 26);
};

export const cy = euVatRule('CY', /^CY(?!12)\d{8}[A-Z]$/, 'CY00000000A', check);
