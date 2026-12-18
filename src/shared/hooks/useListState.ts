'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback, useMemo } from 'react';

import type { FilterValues } from '@/shared/ui/FilterPanel';
import { usePathname, useRouter } from '@/i18n/navigation';

type ListStateOptions = {
  filterKeys: readonly string[];
  defaultTab?: string;
};

/** Reads list state from the URL and exposes setters that replace it without scrolling.
 * Filter changes clear stale page and focus values so the next query starts in the right place. */
export function useListState({ filterKeys, defaultTab }: ListStateOptions) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const update = useCallback(
    (patch: Record<string, string | null>, keepPage = false) => {
      const next = new URLSearchParams(window.location.search);
      for (const [key, value] of Object.entries(patch)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      if (!keepPage) next.delete('page');
      if (!keepPage) next.delete('focus');
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router],
  );

  const filters = useMemo<FilterValues>(
    () => Object.fromEntries(filterKeys.map((key) => [key, params.get(key)?.split(',').filter(Boolean) ?? []])),
    [filterKeys, params],
  );
  const tab = params.get('tab');
  const q = params.get('q') ?? '';
  const page = params.get('page');
  const focus = params.get('focus');

  const query = useMemo(() => {
    const out = new URLSearchParams();
    if (tab) out.set('tab', tab);
    if (q) out.set('q', q);
    if (page) out.set('page', page);
    else if (focus) out.set('focus', focus);
    else out.set('page', '0');
    for (const [key, values] of Object.entries(filters)) if (values.length) out.set(key, values.join(','));
    return out.toString();
  }, [tab, q, page, focus, filters]);

  return {
    tab: tab ?? defaultTab ?? null,
    hasTabParam: Boolean(tab),
    q,
    page: Number(page ?? 0) || 0,
    focus,
    focusAsked: page ? null : focus,
    item: params.get('item'),
    filters,
    query,
    setTab: (value: string) => update({ tab: value }),
    setQ: (value: string) => update({ q: value || null }),
    setPage: (value: number) => update({ page: value ? String(value) : null }, true),
    get: (key: string) => params.get(key),
    set: (patch: Record<string, string | null>) => update(patch),
    narrowed: Boolean(q) || filterKeys.some((key) => filters[key].length > 0),
    clear: () => update(Object.fromEntries(['q', 'field', ...filterKeys].map((key) => [key, null]))),
    setFilters: (values: FilterValues) =>
      update(Object.fromEntries(filterKeys.map((key) => [key, values[key]?.length ? values[key].join(',') : null]))),
  };
}
