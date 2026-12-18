import { searchFold, searchTerm } from '@/shared/lib/searchText';

export const DEFAULT_PAGE_SIZE = 10;

/** Normalized list filters. A null page lets a deep-link target determine which page to return. */
export type ListParams = {
  q: string;
  tab: string | null;
  page: number | null;
  pageSize: number;
  focus: string | null;
  list: (key: string) => string[];
};

/** Parses URL filters and clamps the requested page size to the mock API's limit. */
export const readListParams = (request: Request, defaultPageSize = DEFAULT_PAGE_SIZE): ListParams => {
  const params = new URL(request.url).searchParams;
  const page = params.get('page');
  const pageNumber = Number(page);
  const size = Number(params.get('pageSize'));
  return {
    q: searchTerm(params.get('q') ?? ''),
    tab: params.get('tab'),
    page: page === null ? null : Number.isFinite(pageNumber) ? Math.max(0, Math.trunc(pageNumber)) : 0,
    pageSize: Number.isFinite(size) && size >= 1 ? Math.min(Math.trunc(size), 100) : defaultPageSize,
    focus: params.get('focus'),
    list: (key) => params.get(key)?.split(',').filter(Boolean) ?? [],
  };
};

/** Matches rows against any selected option, or all rows when no values are selected. */
export const anyOf = (selected: string[], test: (value: string) => boolean) =>
  selected.length === 0 || selected.some(test);

/** Matches a normalized query against any supplied field, ignoring missing fields. */
export const matchesText = (q: string, ...texts: (string | null | undefined)[]) =>
  !q || texts.some((t) => t && searchFold(t).includes(q));

/** Orders IDs by code unit like the Go API; localeCompare would depend on the server's locale. */
export const compareIds = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Slices the selected tab and reports counts for every tab. A focus ID can select a page when none was requested. */
export function paginate<T>(
  rows: T[],
  params: ListParams,
  opts: { getId: (row: T) => string; tabs?: Record<string, (row: T) => boolean>; defaultTab?: string },
) {
  const tabs = opts.tabs ?? {};
  const counts = Object.fromEntries(Object.entries(tabs).map(([key, test]) => [key, rows.filter(test).length]));
  const focused = params.focus ? rows.find((r) => opts.getId(r) === params.focus) : undefined;
  const focusTab =
    focused && !params.tab ? (Object.entries(tabs).find(([, test]) => test(focused))?.[0] ?? null) : null;
  const asked = params.tab && tabs[params.tab] ? params.tab : null;
  const tab = asked ?? focusTab ?? opts.defaultTab ?? null;
  const inTab = tab && tabs[tab] ? rows.filter(tabs[tab]) : rows;
  const focusIndex = focused && params.page === null ? inTab.indexOf(focused) : -1;
  const lastPage = Math.max(0, Math.ceil(inTab.length / params.pageSize) - 1);
  const page = focusIndex >= 0 ? Math.floor(focusIndex / params.pageSize) : Math.min(params.page ?? 0, lastPage);
  const start = page * params.pageSize;
  return {
    items: inTab.slice(start, start + params.pageSize),
    total: inTab.length,
    page,
    pageSize: params.pageSize,
    counts,
    tab,
    focusTab,
  };
}
