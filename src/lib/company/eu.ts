import { withPrefix } from './normalize';
import { shape, type BusinessNumberRule } from './rule';

/** VIES uses EL for Greece */
export const vatPrefix = (country: string) => (country === 'GR' ? 'EL' : country);

/** EU VAT number rule: the country prefix is added when missing; verified through VIES */
export const euVatRule = (
  country: string,
  re: RegExp,
  example: string,
  check?: (value: string) => boolean,
): BusinessNumberRule => ({
  example,
  normalize: withPrefix(vatPrefix(country)),
  issue: shape(re, check),
  source: 'VIES',
});
