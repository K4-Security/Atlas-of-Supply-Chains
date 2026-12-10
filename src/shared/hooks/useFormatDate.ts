'use client';

import { useCallback } from 'react';

import { LANG } from '@/i18n/config';

/** Returns a locale-aware date formatter. Date-only strings use UTC to preserve the calendar day. */
export function useFormatDate() {
  return useCallback(
    (value: string, withTime = false) =>
      new Intl.DateTimeFormat(LANG, {
        dateStyle: 'medium',
        ...(/^\d{4}-\d{2}-\d{2}$/.test(value) && { timeZone: 'UTC' }),
        ...(withTime && { timeStyle: 'short' }),
      }).format(new Date(value)),
    [],
  );
}
