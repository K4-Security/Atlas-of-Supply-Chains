import { cookies } from 'next/headers';

import { ADMIN_DEFAULT_LOCALE, ADMIN_LOCALE_COOKIE, isLocale, type Locale } from './config';

/** The admin pages' language: the asc-admin-locale cookie when it names a supported one, otherwise Korean. */
export const getAdminLocale = async (): Promise<Locale> => {
  const stored = (await cookies()).get(ADMIN_LOCALE_COOKIE)?.value;
  return isLocale(stored) ? stored : ADMIN_DEFAULT_LOCALE;
};
