export const IDENTIFIER_STATUS = ['UNREGISTERED', 'VERIFYING', 'VERIFIED', 'FAILED'] as const;
export type IdentifierStatus = (typeof IDENTIFIER_STATUS)[number];

/** Every identifier type the API stores and returns, in display order. Identity verification always lists all four. */
export const IDENTIFIER_ITEM = ['LEI', 'DID', 'GLN', 'VLEI'] as const;
export type IdentifierItem = (typeof IDENTIFIER_ITEM)[number];

/** Identifiers supported by the client in display order. The vLEI upload stores the LEI it proves. */
export const ACTIVE_IDENTIFIER_ITEMS = ['LEI', 'DID', 'GLN', 'VLEI'] as const satisfies readonly IdentifierItem[];
export type ActiveIdentifierItem = (typeof ACTIVE_IDENTIFIER_ITEMS)[number];
export const isActiveIdentifierItem = (item: IdentifierItem): item is ActiveIdentifierItem =>
  (ACTIVE_IDENTIFIER_ITEMS as readonly IdentifierItem[]).includes(item);

export const IDENTIFIER_TRIGGER = ['REGISTER', 'EDIT', 'RECHECK'] as const;
export type IdentifierTrigger = (typeof IDENTIFIER_TRIGGER)[number];

/** Status of one verification run in the history, apart from the company's IdentifierStatus. */
export const IDENTIFIER_RUN_STATUS = ['VERIFYING', 'VERIFIED', 'FAILED'] as const;
export type IdentifierRunStatus = (typeof IDENTIFIER_RUN_STATUS)[number];

export const IDENTIFIER_ITEM_RESULT = [
  'NOT_ENTERED',
  'UNVERIFIED',
  'VERIFYING',
  'PASSED',
  'EXPIRED',
  'FAILED',
] as const;
export type IdentifierItemResult = (typeof IDENTIFIER_ITEM_RESULT)[number];

export const IDENTITY_VALIDITY = ['VALID', 'INVALID'] as const;
export type IdentityValidity = (typeof IDENTITY_VALIDITY)[number];
export const EXPIRY_SOON_DAYS = 30;

export const IDENTIFIER_DISPLAY = [...IDENTIFIER_STATUS, 'EXPIRED'] as const;
export type IdentifierDisplay = (typeof IDENTIFIER_DISPLAY)[number];
/** Maps a verified but invalid account to the expired display state. */
export const identifierDisplay = (status: IdentifierStatus, validity: IdentityValidity | null): IdentifierDisplay =>
  status === 'VERIFIED' && validity === 'INVALID' ? 'EXPIRED' : status;

/** Every registered identifier passed and none has expired: pending, failed and expired companies do not count. */
export const isIdentityVerified = (status: IdentifierStatus, validity: IdentityValidity | null) =>
  identifierDisplay(status, validity) === 'VERIFIED' && validity === 'VALID';
