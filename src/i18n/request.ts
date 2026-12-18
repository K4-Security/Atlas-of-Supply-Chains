import { getRequestConfig } from 'next-intl/server';
import { cookies } from 'next/headers';

import { defaultLocale, isLocale, LOCALE_COOKIE, type Locale } from './config';
import { loadMessages } from './messages';

// No locale in the URL: the cookie keeps the choice; without one, English.
export default getRequestConfig(async () => {
  const stored = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale: Locale = isLocale(stored) ? stored : defaultLocale;
  return { locale, messages: await loadMessages(locale) };
});
