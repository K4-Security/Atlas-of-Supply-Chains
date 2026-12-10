'use client';

import { useMemo } from 'react';

import { LANG } from '@/i18n/config';

/** Builds localized, alphabetized options for the supplied region codes. */
export function useCountryOptions(codes: readonly string[]) {
  return useMemo(() => {
    const names = new Intl.DisplayNames([LANG], { type: 'region' });
    return codes.map((code) => ({ value: code, label: names.of(code) ?? code, flag: code })).sort((a, b) => a.label.localeCompare(b.label, LANG));
  }, [codes]);
}
