'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback } from 'react';
import { usePathname, useRouter } from '@/i18n/navigation';

/** Validates the URL's view against the allowed values. Updates replace the URL and retain only explicitly supplied parameters. */
export function useViewParam<T extends string>(values: readonly T[], fallback: T) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const raw = params.get('view') as T | null;
  const view = raw && values.includes(raw) ? raw : fallback;
  const setView = useCallback(
    (next: T, keep: Record<string, string> = {}) => {
      const qs = new URLSearchParams(keep);
      if (next !== fallback) qs.set('view', next);
      const s = qs.toString();
      router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false });
    },
    [fallback, pathname, router],
  );
  return [view, setView] as const;
}
