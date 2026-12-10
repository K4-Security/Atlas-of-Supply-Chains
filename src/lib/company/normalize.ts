/** Upper case without spaces, dots, hyphens, or slashes */
export const compact = (value: string) => value.toUpperCase().replace(/[\s.\-/]/g, '');

export const onlyDigits = (value: string) => value.replace(/\D/g, '');

/** Digits and hyphens only (tax codes with a branch suffix) */
export const taxCodeChars = (value: string) => value.replace(/[^\d-]/g, '');

const startsWithCountryCode = (value: string) => /^[A-Z]{2}/.test(value);

/** Compacts a value and adds the given prefix when it does not start with a country code */
export const withPrefix = (prefix: string) => (value: string) => {
  const v = compact(value);
  return startsWithCountryCode(v) ? v : `${prefix}${v}`;
};

/** 9 digits as NN-NNNNNNN; anything else is returned trimmed */
export const einFormat = (value: string) => {
  const d = onlyDigits(value);
  return d.length === 9 ? `${d.slice(0, 2)}-${d.slice(2)}` : value.trim();
};

/** 9 digits with or without CHE as CHE-NNN.NNN.NNN; anything else compacted */
export const uidFormat = (value: string) => {
  const d = compact(value).replace(/^CHE/, '');
  return /^\d{9}$/.test(d) ? `CHE-${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}` : compact(value);
};
