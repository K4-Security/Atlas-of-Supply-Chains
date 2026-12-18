import { TUTORIAL_PARTNER } from '@/constants/demo';
import type { GuideProgress } from '@/hooks/guide';
import { pathOf, ROUTES } from '@/shared/config';

type NavMenu = 'profile' | 'identify' | 'connect' | 'onboarding';

/** A step's screen, its menu name, and its tab where the page has tabs; first is the tab an address without ?view= opens. */
export type Destination = { href: string; nav: NavMenu; tab?: { view: string; first?: boolean } };

export const DESTINATIONS = {
  myCompany: { href: ROUTES.myCompany, nav: 'profile' },
  companySearch: { href: ROUTES.companySearch, nav: 'identify' },
  connected: { href: ROUTES.connectionRequests, nav: 'connect', tab: { view: 'connected', first: true } },
  connectionReceived: { href: ROUTES.connectionReceived, nav: 'connect', tab: { view: 'received' } },
  connectionSent: { href: ROUTES.connectionSent, nav: 'connect', tab: { view: 'sent' } },
  dataReceived: { href: ROUTES.dataReceived, nav: 'onboarding', tab: { view: 'received' } },
} satisfies Record<string, Destination>;

/** Where the step's next move happens. */
export function stepDestination(progress: GuideProgress, partnerReady: boolean): Destination {
  switch (progress.step) {
    case 'connect':
      if (progress.pendingReceived > 0) return DESTINATIONS.connectionReceived;
      // Waiting on someone else's answer, with no demo partner to try meanwhile: the sent list is all there is to see.
      if (progress.pendingSent && !(partnerReady && progress.pendingSent !== TUTORIAL_PARTNER.name))
        return DESTINATIONS.connectionSent;
      return DESTINATIONS.companySearch;
    case 'request':
      return DESTINATIONS.connected;
    default:
      return DESTINATIONS.myCompany;
  }
}

export const isAt = ({ href, tab }: Destination, pathname: string, view: string | null) =>
  pathOf(href) === pathname && (!tab || view === tab.view || Boolean(tab.first && !view));
