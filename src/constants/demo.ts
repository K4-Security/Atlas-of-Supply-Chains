import { BUSINESS_EXAMPLE, businessNumberCheckDigit } from '@/constants/company';

// TODO(demo): Demo-only; set to false before production so the forms start empty.
export const DEMO_PREFILL = true;

// TODO(demo): Demo-only guest / guest account; remove before production.
export const GUEST_LOGIN = { email: 'guest', password: 'guest' };

// TODO(demo): Demo-only operator sign-in for local and demo servers; real operators come from server settings.
export const DEMO_ADMIN_LOGIN = { loginId: 'admin', password: 'admin' };

// TODO(demo): Demo-only guide partner that the mock API accepts at once; choose a real partner before production.
export const TUTORIAL_PARTNER = { id: 'company-guest', name: 'K4SECURITY' } as const;

// TODO(demo): Demo-only guest2, guest3, ... sign-in IDs (the Go API accepts them too); remove before production.
export const DEMO_GUEST_ID = /^guest\d+$/;

// TODO(demo): Demo-only password exception (guest2 / guest2); remove before production.
export const isDemoGuestPassword = (id: string, password: string) =>
  DEMO_GUEST_ID.test(id.trim()) && password === id.trim();

/** Returns the password for a changed sign-in ID: a guest password follows a guest ID, anything else stays. */
export const followGuestId = (id: string, password: string) =>
  DEMO_PREFILL && DEMO_GUEST_ID.test(id.trim()) && DEMO_GUEST_ID.test(password) ? id.trim() : password;

/** Returns the next demo guest ID, or null for a non-demo ID. */
export const nextDemoGuestId = (id: string) =>
  DEMO_GUEST_ID.test(id) ? `guest${Number(id.slice('guest'.length)) + 1}` : null;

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

// TODO(demo): Demo-only. Sentences stored in the demo data, with their common.demoMessage keys; remove before production.
export const DEMO_MESSAGES = new Map([
  ['We’d like to connect so we can request data references from your company.', 'connect'],
  [
    'We source etching chemicals from you and would like to connect.\nWe need carbon footprint and origin data.',
    'connectEtching',
  ],
  ['We are looking for a second source of security sensor modules.', 'connectSensor'],
  ['We need a second source of board-to-board connectors for the camera module.', 'connectConnector'],
  [
    'We plan to mount your camera modules on our inspection drones.\nWe will need carbon footprint and origin data.',
    'connectDrone',
  ],
  ['We are not sourcing this material at the moment.', 'rejectSourcing'],
  ['We are not supplying cover glass for this product line.', 'rejectCoverGlass'],
  ['Please describe the scope of cooperation and the data items you need.', 'needsScope'],
  ['Please tell us which adhesive grades and data items you need.', 'needsAdhesive'],
  ['We need the following data to calculate our product carbon footprint.', 'dataFootprint'],
  ['We are waiting for composition data from our own supplier.', 'extendSupplier'],
  ['Our cell supplier is still preparing the composition sheet.', 'extendCell'],
] as const);
