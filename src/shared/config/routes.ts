export const ROUTES = {
  intro: '/',
  login: '/login',
  signup: '/signup',
  invite: (code: string) => `/invite/${encodeURIComponent(code)}`,
  dashboard: '/dashboard',
  companySearch: '/identify/search',
  connectionRequests: '/connect/requests',
  connectionReceived: '/connect/requests?view=received',
  connectionSent: '/connect/requests?view=sent',
  network: '/network',
  dataRequest: '/onboarding/requests',
  dataRequestNew: '/onboarding/requests/new',
  dataReceived: '/onboarding/requests?view=received',
  myCompany: '/me/company',
  identifierIssuance: '/me/identifiers',
} as const;

/** Appends encoded parameters while keeping any existing path query. */
export const withQuery = (path: string, params: Record<string, string>) => {
  const qs = new URLSearchParams(params).toString();
  return qs ? `${path}${path.includes('?') ? '&' : '?'}${qs}` : path;
};

/** Builds a sign-in URL with an optional return destination. */
export const loginPath = (next?: string) => {
  const params = new URLSearchParams();
  if (next && next !== ROUTES.dashboard) params.set('next', next);
  const qs = params.toString();
  return qs ? `${ROUTES.login}?${qs}` : ROUTES.login;
};

/** Returns an allowlisted post-login path or null so the caller can choose its default. */
export const safeNextPath = (next: string | null) =>
  next && /^\/(dashboard|identify|connect|onboarding|me|dev)(\/|\?|$)/.test(next) ? next : null;

