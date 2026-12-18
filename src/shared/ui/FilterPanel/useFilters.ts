import { useState } from 'react';

export type FilterGroup = {
  key: string;
  label: string;
  options: { value: string; label: string; flag?: string }[];
  kind?: 'multi' | 'single' | 'search' | 'period';
};
export type FilterValues = Record<string, string[]>;
/** Maps filter keys to client-side predicate functions. */
export type FilterMatchers<T> = Record<string, (row: T, selected: string[]) => boolean>;

/** Pairs filter definitions with local or supplied state and exposes row matching for client-side lists. */
export function useFilters<T>(
  groups: FilterGroup[],
  matchers: FilterMatchers<T> = {},
  store?: { values: FilterValues; set: (values: FilterValues) => void },
) {
  const [local, setLocal] = useState<FilterValues>({});
  const values = store?.values ?? local;
  const setValues = (next: FilterValues | ((prev: FilterValues) => FilterValues)) => {
    const resolved = typeof next === 'function' ? next(values) : next;
    if (store) store.set(resolved);
    else setLocal(resolved);
  };
  const [open, setOpen] = useState(false);
  const count = Object.values(values).reduce((sum, list) => sum + list.length, 0);
  const apply = (rows: T[]) =>
    rows.filter((row) =>
      Object.entries(values).every(
        ([key, selected]) => !selected.length || !matchers[key] || matchers[key](row, selected),
      ),
    );
  return { groups, values, setValues, open, setOpen, count, apply, reset: () => setValues({}) };
}
export type FiltersState<T> = ReturnType<typeof useFilters<T>>;
