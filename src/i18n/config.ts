/**
 * Every supported language, in menu order. Add a language here and a matching locales/<key> folder.
 * code is the short label shown, name is the language named in itself, flag is an ISO 3166 country code.
 */
export const LANGUAGES = {
  en: { code: 'EN', name: 'English', flag: 'US' },
  ko: { code: 'KR', name: '한국어', flag: 'KR' },
} as const satisfies Record<string, { code: string; name: string; flag: string }>;
export type Locale = keyof typeof LANGUAGES;
export const locales = Object.keys(LANGUAGES) as Locale[];
export const defaultLocale: Locale = 'en';

/** Cookie that keeps the user's choice so the server can render in that language. */
export const LOCALE_COOKIE = 'asc-locale';

export const isLocale = (value: unknown): value is Locale => locales.includes(value as Locale);

/** Admin pages start in Korean whatever the company pages use; they never read or write asc-locale. */
export const ADMIN_DEFAULT_LOCALE: Locale = 'ko';
/** Optional cookie that lets an operator see the admin pages in another supported language. */
export const ADMIN_LOCALE_COOKIE = 'asc-admin-locale';
