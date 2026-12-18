'use client';

import { useCallback, useMemo } from 'react';

import { useLocale } from 'next-intl';

/** Returns a locale-aware region label lookup. Missing values return null. */
export function useCountryName() {
  const locale = useLocale();
  const names = useMemo(() => new Intl.DisplayNames([locale], { type: 'region' }), [locale]);
  return useCallback((code: string | null | undefined) => (code ? (names.of(code) ?? code) : null), [names]);
}
