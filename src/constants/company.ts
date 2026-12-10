import type { ActiveIdentifierItem } from '@/constants/identifier';

/** Controls whether a failed business check prevents saving in the demo. */
export const BUSINESS_CHECK_REQUIRED = false;

/** Shared registration fixture exempt from the demo's uniqueness check. */
export const BUSINESS_EXAMPLE = { representativeName: 'HAN DOYUN', openingDate: '2016-03-14', businessNumber: '0988672413' } as const;

export const COMPANY_MAX = { name: 100, businessNumber: 30, representativeName: 60, address: 200, addressDetail: 200, lei: 100, did: 200, gln: 200 } as const;

export const COUNTRY_CODES = [
  'AD', 'AE', 'AF', 'AG', 'AI', 'AL', 'AM', 'AO', 'AQ', 'AR', 'AS', 'AT', 'AU', 'AW', 'AX', 'AZ',
  'BA', 'BB', 'BD', 'BE', 'BF', 'BG', 'BH', 'BI', 'BJ', 'BL', 'BM', 'BN', 'BO', 'BQ', 'BR', 'BS',
  'BT', 'BV', 'BW', 'BY', 'BZ', 'CA', 'CC', 'CD', 'CF', 'CG', 'CH', 'CI', 'CK', 'CL', 'CM', 'CN',
  'CO', 'CR', 'CU', 'CV', 'CW', 'CX', 'CY', 'CZ', 'DE', 'DJ', 'DK', 'DM', 'DO', 'DZ', 'EC', 'EE',
  'EG', 'EH', 'ER', 'ES', 'ET', 'FI', 'FJ', 'FK', 'FM', 'FO', 'FR', 'GA', 'GB', 'GD', 'GE', 'GF',
  'GG', 'GH', 'GI', 'GL', 'GM', 'GN', 'GP', 'GQ', 'GR', 'GS', 'GT', 'GU', 'GW', 'GY', 'HK', 'HM',
  'HN', 'HR', 'HT', 'HU', 'ID', 'IE', 'IL', 'IM', 'IN', 'IO', 'IQ', 'IR', 'IS', 'IT', 'JE', 'JM',
  'JO', 'JP', 'KE', 'KG', 'KH', 'KI', 'KM', 'KN', 'KP', 'KR', 'KW', 'KY', 'KZ', 'LA', 'LB', 'LC',
  'LI', 'LK', 'LR', 'LS', 'LT', 'LU', 'LV', 'LY', 'MA', 'MC', 'MD', 'ME', 'MF', 'MG', 'MH', 'MK',
  'ML', 'MM', 'MN', 'MO', 'MP', 'MQ', 'MR', 'MS', 'MT', 'MU', 'MV', 'MW', 'MX', 'MY', 'MZ', 'NA',
  'NC', 'NE', 'NF', 'NG', 'NI', 'NL', 'NO', 'NP', 'NR', 'NU', 'NZ', 'OM', 'PA', 'PE', 'PF', 'PG',
  'PH', 'PK', 'PL', 'PM', 'PN', 'PR', 'PS', 'PT', 'PW', 'PY', 'QA', 'RE', 'RO', 'RS', 'RU', 'RW',
  'SA', 'SB', 'SC', 'SD', 'SE', 'SG', 'SH', 'SI', 'SJ', 'SK', 'SL', 'SM', 'SN', 'SO', 'SR', 'SS',
  'ST', 'SV', 'SX', 'SY', 'SZ', 'TC', 'TD', 'TF', 'TG', 'TH', 'TJ', 'TK', 'TL', 'TM', 'TN', 'TO',
  'TR', 'TT', 'TV', 'TW', 'TZ', 'UA', 'UG', 'UM', 'US', 'UY', 'UZ', 'VA', 'VC', 'VE', 'VG', 'VI',
  'VN', 'VU', 'WF', 'WS', 'YE', 'YT', 'ZA', 'ZM', 'ZW',
] as const;
export type CountryCode = (typeof COUNTRY_CODES)[number];

export const ROAD_ADDRESS_COUNTRY: CountryCode = 'KR';

// Typed identifier values only: a vLEI credential is a file, and its LEI is found through the LEI field.
export const SEARCH_FIELDS = ['ALL', 'NAME', 'LEI', 'DID', 'GLN'] as const satisfies readonly ('ALL' | 'NAME' | ActiveIdentifierItem)[];
export type SearchField = (typeof SEARCH_FIELDS)[number];

export const SEARCH_IDENTIFIER_FILTERS = ['VERIFIED', 'EXPIRED', 'VERIFYING', 'FAILED'] as const;
/** Our relation to a listed company; NONE differs from SupplyStatus NOT_CONNECTED by API field, not by meaning. */
export const COMPANY_RELATION = ['NONE', 'REQUESTED', 'CONNECTED', 'REJECTED'] as const;
export type CompanyRelation = (typeof COMPANY_RELATION)[number];
export const SEARCH_RELATION_FILTERS = COMPANY_RELATION;
export type SearchIdentifierFilter = (typeof SEARCH_IDENTIFIER_FILTERS)[number];
export type SearchRelationFilter = (typeof SEARCH_RELATION_FILTERS)[number];

export const normalizeBusinessNumber = (value: string) => value.replace(/\D/g, '').slice(0, 10);

export const formatBusinessNumber = (value: string) => {
  const d = normalizeBusinessNumber(value);
  return [d.slice(0, 3), d.slice(3, 5), d.slice(5)].filter(Boolean).join('-');
};

const CHECK_WEIGHTS = [1, 3, 7, 1, 3, 7, 1, 3, 5] as const;
/** Calculates the Korean registration check digit from its nine-digit prefix. */
export const businessNumberCheckDigit = (first9: string) => {
  const digits = [...first9].map(Number);
  const sum = CHECK_WEIGHTS.reduce((acc, w, i) => acc + digits[i] * w, 0) + Math.floor((digits[8] * 5) / 10);
  return (10 - (sum % 10)) % 10;
};

/** Returns the Korean registration format or check-digit error, or null when valid. */
export const businessNumberIssue = (value: string): 'validation.businessNumber' | 'validation.businessNumberInvalid' | null => {
  const d = normalizeBusinessNumber(value);
  if (d.length !== 10) return 'validation.businessNumber';
  return businessNumberCheckDigit(d.slice(0, 9)) === Number(d[9]) ? null : 'validation.businessNumberInvalid';
};
