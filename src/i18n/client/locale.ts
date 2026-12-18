'use client';

import { ADMIN_LOCALE_COOKIE, LOCALE_COOKIE, type Locale } from '../config';

const YEAR = 60 * 60 * 24 * 365;

/** Keeps the company pages' choice in the cookie the server reads. */
export const storeLocale = (locale: Locale) => {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${YEAR}; samesite=lax`;
};

/** The admin pages keep their own choice in a separate cookie. */
export const storeAdminLocale = (locale: Locale) => {
  document.cookie = `${ADMIN_LOCALE_COOKIE}=${locale}; path=/; max-age=${YEAR}; samesite=lax`;
};
