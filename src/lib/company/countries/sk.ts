import { czechSlovakBirthNumber } from '@/lib/company/checksum';
import { euVatRule } from '@/lib/company/eu';

const check = (v: string) => {
  const number = v.slice(2);
  return (/^[1-9]\d[234789]/.test(number) && Number(number) % 11 === 0) || czechSlovakBirthNumber(number);
};

export const sk = euVatRule('SK', /^SK\d{10}$/, 'SK1020000001', check);
