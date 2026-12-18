'use client';

import { useCallback } from 'react';

import { useLocale } from 'next-intl';

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
];

/** Returns a formatter that rounds the offset from now to the largest supported time unit. */
export function useRelativeTime() {
  const locale = useLocale();
  return useCallback(
    (iso: string) => {
      const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
      const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
      for (const [unit, size] of UNITS) {
        if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
      }
      return rtf.format(0, 'second');
    },
    [locale],
  );
}
