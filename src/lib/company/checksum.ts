export const digitsOf = (value: string) => [...value].map(Number);

/** Uses one positional weight per digit to calculate the checksum total. */
export const weightedSum = (value: string, weights: readonly number[]) =>
  digitsOf(value).reduce((sum, digit, i) => sum + digit * weights[i], 0);

/** Checks that the calendar fields describe a real date. */
export const calendarDate = (year: number, month: number, day: number) => {
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
};

/** Remainder of a long digit string divided by 97 */
export const mod97 = (numeric: string) => [...numeric].reduce((r, c) => (r * 10 + Number(c)) % 97, 0);

/** Letters as two-digit numbers (A = 10 … Z = 35), digits unchanged */
export const lettersToNumbers = (value: string) =>
  [...value].map((c) => (/[A-Z]/.test(c) ? String(c.charCodeAt(0) - 55) : c)).join('');

export const luhn = (digits: string) =>
  digitsOf(digits)
    .reverse()
    .reduce((acc, d, i) => acc + (i % 2 === 1 ? (d * 2 > 9 ? d * 2 - 9 : d * 2) : d), 0) %
    10 ===
  0;

/** Validates the date encoding and checksum used by Czech and Slovak birth numbers. */
export const czechSlovakBirthNumber = (number: string) => {
  const short = number.length === 9;
  const yy = Number(number.slice(0, 2));
  const year = short ? (yy >= 80 ? 1800 : 1900) + yy : (yy < 54 ? 2000 : 1900) + yy;
  const month = (Number(number.slice(2, 4)) % 50) % 20;
  const day = Number(number.slice(4, 6));
  return (
    calendarDate(year, month, day) &&
    (short ? year <= 1953 : Number(number.at(-1)) === (Number(number.slice(0, -1)) % 11) % 10)
  );
};
