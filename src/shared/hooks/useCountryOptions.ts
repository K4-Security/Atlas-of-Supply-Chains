'use client';

import { useMemo } from 'react';

import { useLocale } from 'next-intl';

/** Builds localized, alphabetized options for the supplied region codes. */
export function useCountryOptions(codes: readonly string[]) {
  const locale = useLocale();
  return useMemo(() => {
    const names = new Intl.DisplayNames([locale], { type: 'region' });
    return codes
      .map((code) => ({ value: code, label: names.of(code) ?? code, flag: code }))
      .sort((a, b) => a.label.localeCompare(b.label, locale));
  }, [codes, locale]);
}
