import { euVatRule } from '@/lib/company/eu';
import { luhn } from '@/lib/company/checksum';

/** TVA: FR + 2-character key + SIREN (Luhn). A numeric key is (12 + 3 × (SIREN mod 97)) mod 97 */
const check = (v: string) => {
  const key = v.slice(2, 4);
  const siren = v.slice(4);
  if (!luhn(siren)) return false;
  return /^\d{2}$/.test(key) ? (12 + 3 * (Number(siren) % 97)) % 97 === Number(key) : true;
};

export const fr = euVatRule('FR', /^FR[0-9A-HJ-NP-Z]{2}\d{9}$/, 'FR12345678901', check);
