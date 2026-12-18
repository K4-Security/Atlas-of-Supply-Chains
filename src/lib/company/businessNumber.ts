import { at } from '@/lib/company/countries/at';
import { be } from '@/lib/company/countries/be';
import { bg } from '@/lib/company/countries/bg';
import { ch } from '@/lib/company/countries/ch';
import { cn } from '@/lib/company/countries/cn';
import { cy } from '@/lib/company/countries/cy';
import { cz } from '@/lib/company/countries/cz';
import { de } from '@/lib/company/countries/de';
import { dk } from '@/lib/company/countries/dk';
import { ee } from '@/lib/company/countries/ee';
import { es } from '@/lib/company/countries/es';
import { fi } from '@/lib/company/countries/fi';
import { fr } from '@/lib/company/countries/fr';
import { gb } from '@/lib/company/countries/gb';
import { gr } from '@/lib/company/countries/gr';
import { hr } from '@/lib/company/countries/hr';
import { hu } from '@/lib/company/countries/hu';
import { ie } from '@/lib/company/countries/ie';
import { it } from '@/lib/company/countries/it';
import { jp } from '@/lib/company/countries/jp';
import { kr } from '@/lib/company/countries/kr';
import { lt } from '@/lib/company/countries/lt';
import { lu } from '@/lib/company/countries/lu';
import { lv } from '@/lib/company/countries/lv';
import { mt } from '@/lib/company/countries/mt';
import { mx } from '@/lib/company/countries/mx';
import { nl } from '@/lib/company/countries/nl';
import { pl } from '@/lib/company/countries/pl';
import { pt } from '@/lib/company/countries/pt';
import { ro } from '@/lib/company/countries/ro';
import { se } from '@/lib/company/countries/se';
import { si } from '@/lib/company/countries/si';
import { sk } from '@/lib/company/countries/sk';
import { tw } from '@/lib/company/countries/tw';
import { us } from '@/lib/company/countries/us';
import { vn } from '@/lib/company/countries/vn';
import type { BusinessNumberIssue, BusinessNumberRule } from './rule';

export type { BusinessCheckSource, BusinessNumberIssue, BusinessNumberRule } from './rule';
export { vatPrefix } from './eu';

const RULES: Record<string, BusinessNumberRule> = {
  KR: kr,
  JP: jp,
  US: us,
  GB: gb,
  CH: ch,
  TW: tw,
  CN: cn,
  VN: vn,
  MX: mx,
  AT: at,
  BE: be,
  BG: bg,
  CY: cy,
  CZ: cz,
  DE: de,
  DK: dk,
  EE: ee,
  ES: es,
  FI: fi,
  FR: fr,
  GR: gr,
  HR: hr,
  HU: hu,
  IE: ie,
  IT: it,
  LT: lt,
  LU: lu,
  LV: lv,
  MT: mt,
  NL: nl,
  PL: pl,
  PT: pt,
  RO: ro,
  SE: se,
  SI: si,
  SK: sk,
};

export const BUSINESS_NUMBER_COUNTRIES = Object.keys(RULES);

/** Rule of a country; a missing country means Korea, an unsupported one null (free text) */
export const businessNumberRule = (country: string | undefined): BusinessNumberRule | null =>
  RULES[country || 'KR'] ?? null;

/**
 * Normalizes a registration number according to the country rule.
 *
 * @param country - The region code. Omit it to use the Korean rule.
 * @param value - The value entered by the user.
 * @returns The normalized value, or trimmed input when the country has no rule.
 *
 * @example Normalize a Swiss company number
 *
 * ```ts
 * const number = normalizeFor('CH', 'CHE-123.456.789');
 * ```
 */
export const normalizeFor = (country: string | undefined, value: string) =>
  businessNumberRule(country)?.normalize(value) ?? value.trim();

/** Returns the local validation issue, or null for valid input or a country without a validation rule. */
export const businessNumberIssueFor = (country: string | undefined, value: string): BusinessNumberIssue | null => {
  const rule = businessNumberRule(country);
  return rule ? rule.issue(rule.normalize(value)) : null;
};

/** Countries with a verification step: an official source, or the demo rule while it is not configured */
export const hasBusinessCheck = (country: string | undefined) => Boolean(businessNumberRule(country)?.source);
