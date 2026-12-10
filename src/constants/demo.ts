import { BUSINESS_EXAMPLE, businessNumberCheckDigit } from '@/constants/company';

/** Enables demo credentials and sample company fields in the authentication forms. */
export const DEMO_PREFILL = true;

/** The K4SECURITY demo account uses a plain sign-in ID. */
export const GUEST_LOGIN = { email: 'guest', password: 'guest' };

/** Demo sign-ups use guest2, guest3, ... as the sign-in id; the Go API accepts the same pattern. */
export const DEMO_GUEST_ID = /^guest\d+$/;

/** A guest id may use itself as the password (guest2 / guest2); every other account follows the password rule. */
export const isDemoGuestPassword = (id: string, password: string) => DEMO_GUEST_ID.test(id.trim()) && password === id.trim();

/** Returns the next demo guest ID, or null for a non-demo ID. */
export const nextDemoGuestId = (id: string) => (DEMO_GUEST_ID.test(id) ? `guest${Number(id.slice('guest'.length)) + 1}` : null);

export const DEMO_COMPANY = {
  name: 'SOULBRAIN',
  country: 'KR',
  representativeName: BUSINESS_EXAMPLE.representativeName,
  openingDate: BUSINESS_EXAMPLE.openingDate,
  address: '127 Pangyo Techno-ro, Seongnam-si, Gyeonggi-do',
};

// Every form starts from guest2 and nothing is kept in the browser; a taken id moves to the next number on submit.
const FIRST_DEMO_GUEST_ID = 'guest2';

/** Generates a sign-up fixture with a fresh KR business number to avoid collisions across demo sign-ups.
 * The number has a valid check digit and avoids the mock closed-business case. */
export const demoRegistration = () => {
  let businessNumber = '';
  while (!businessNumber) {
    const first9 = `${1 + Math.floor(Math.random() * 8)}${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`;
    const check = businessNumberCheckDigit(first9);
    if (check !== 0) businessNumber = `${first9}${check}`;
  }
  return { email: FIRST_DEMO_GUEST_ID, password: FIRST_DEMO_GUEST_ID, businessNumber };
};
