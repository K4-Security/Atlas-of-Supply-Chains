import { ROUTES } from '@/shared/config';

import type { Me } from '@/schema/auth';

/** Classifies a route by whether it permits signed-out visitors. */
export type GuardArea = 'auth' | 'main';

/** Returns a redirect when session state and route access disagree, or null when the route is allowed. */
export const resolveGuardRedirect = (area: GuardArea, me: Me | null): string | null => {
  if (!me) return area === 'auth' ? null : ROUTES.login;
  return area === 'main' ? null : ROUTES.dashboard;
};
