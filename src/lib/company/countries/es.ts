import { luhn } from '@/lib/company/checksum';
import { euVatRule } from '@/lib/company/eu';

const check = (v: string) => {
  const number = v.slice(2);
  const first = number[0];
  const middle = number.slice(1, -1);
  const control = number.at(-1)!;
  if (/^[0-9KLMXYZ]$/.test(first)) {
    const leading = /[XYZ]/.test(first) ? 'XYZ'.indexOf(first) : /\d/.test(first) ? Number(first) : 0;
    const remainder = Number(String(leading) + middle) % 23;
    return 'TRWAGMYFPDXBNJZSQVHLCKE'[remainder] === control;
  }

  return luhn(middle + (/[0-9]/.test(control) ? control : 'JABCDEFGHI'.indexOf(control)));
};

export const es = euVatRule('ES', /^ES(?:[A-HJNPQRSUVW]\d{7}[0-9A-J]|[0-9KLMXYZ]\d{7}[A-Z])$/, 'ESB00000001', check);
