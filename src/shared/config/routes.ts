/** Appends encoded parameters while keeping any existing path query. */
export const withQuery = (path: string, params: Record<string, string>) => {
  const qs = new URLSearchParams(params).toString();
  return qs ? `${path}${path.includes('?') ? '&' : '?'}${qs}` : path;
};

/** Tabs of the pages that take ?view=, in display order; the first is the default. */
export const ROUTE_VIEWS = {
  connectionRequests: ['connected', 'sent', 'received'],
  dataRequest: ['sent', 'received'],
} as const;
type ViewPage = keyof typeof ROUTE_VIEWS;

const PATHS = {
  intro: '/',
  login: '/login',
  signup: '/signup',
  dashboard: '/dashboard',
  companySearch: '/identify/search',
  connectionRequests: '/connect/requests',
  network: '/network',
  dataRequest: '/onboarding/requests',
  dataRequestNew: '/onboarding/requests/new',
  myCompany: '/me/company',
  identifierIssuance: '/me/identifiers',
  admin: '/admin',
} as const;

/** A page opened on one of its tabs; a misspelt view fails the type check. */
export const viewPath = <P extends ViewPage>(page: P, view: (typeof ROUTE_VIEWS)[P][number]) =>
  withQuery(PATHS[page], { view });

export const ROUTES = {
  ...PATHS,
  invite: (code: string) => `/invite/${encodeURIComponent(code)}`,
  connectionReceived: viewPath('connectionRequests', 'received'),
  connectionSent: viewPath('connectionRequests', 'sent'),
  dataReceived: viewPath('dataRequest', 'received'),
  dataSent: viewPath('dataRequest', 'sent'),
};

/** The path of a route without its query, for comparing with usePathname(). */
export const pathOf = (href: string) => href.split('?')[0];

/** Builds a sign-in URL with an optional return destination. */
export const loginPath = (next?: string) => {
  const params = new URLSearchParams();
  if (next && next !== ROUTES.dashboard) params.set('next', next);
  const qs = params.toString();
  return qs ? `${ROUTES.login}?${qs}` : ROUTES.login;
};

// The signed-in pages' first path segments, so a new page is allowed after sign-in without a second list.
const AFTER_LOGIN = new Set(
  Object.entries(PATHS)
    .filter(([key]) => !['intro', 'login', 'signup'].includes(key))
    .map(([, path]) => path.split('/')[1]),
);

/** Returns an allowlisted post-login path or null so the caller can choose its default. */
export const safeNextPath = (next: string | null) =>
  next?.startsWith('/') && AFTER_LOGIN.has(next.slice(1).split(/[/?]/)[0]) ? next : null;
