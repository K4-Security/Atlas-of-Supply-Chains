'use client';

import { useCallback } from 'react';

import { useLocale } from 'next-intl';

/** Returns a locale-aware date formatter. Date-only strings use UTC to preserve the calendar day. */
export function useFormatDate() {
  const locale = useLocale();
  return useCallback(
    (value: string, withTime = false) =>
      new Intl.DateTimeFormat(locale, {
        dateStyle: 'medium',
        ...(/^\d{4}-\d{2}-\d{2}$/.test(value) && { timeZone: 'UTC' }),
        ...(withTime && { timeStyle: 'short' }),
      }).format(new Date(value)),
    [locale],
  );
}
