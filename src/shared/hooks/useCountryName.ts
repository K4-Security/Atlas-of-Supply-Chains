'use client';

import { useCallback, useMemo } from 'react';

import { LANG } from '@/i18n/config';

/** Returns a locale-aware region label lookup. Missing values return null. */
export function useCountryName() {
  const names = useMemo(() => new Intl.DisplayNames([LANG], { type: 'region' }), []);
  return useCallback((code: string | null | undefined) => (code ? (names.of(code) ?? code) : null), [names]);
}
