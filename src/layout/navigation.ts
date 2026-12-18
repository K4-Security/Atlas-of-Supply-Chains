import { ROUTES } from '@/shared/config';
import type { IconName } from '@/shared/ui/Icon';

export type NavKey =
  | 'dashboard'
  | 'identify'
  | 'connect'
  | 'network'
  | 'onboarding'
  | 'profile'
  | 'issuance'
  | 'support'
  | 'faq';

export const NAV_ICON_MAP = {
  dashboard: 'dashboard',
  identify: 'identify',
  connect: 'connect',
  network: 'hub',
  onboarding: 'onboarding',
  profile: 'profile',
  issuance: 'link',
  support: 'support',
  faq: 'faq',
} as const satisfies Record<NavKey, IconName>;

export type NavChild = { labelKey: string; href: string };
export type NavItem = { key: NavKey; labelKey: string; href?: string; children?: NavChild[] };

export const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', labelKey: 'dashboard', href: ROUTES.dashboard },
  { key: 'identify', labelKey: 'identify', href: ROUTES.companySearch },
  { key: 'connect', labelKey: 'connect', href: ROUTES.connectionRequests },
  { key: 'network', labelKey: 'network', href: ROUTES.network },
  { key: 'onboarding', labelKey: 'onboarding', href: ROUTES.dataRequest },
  { key: 'profile', labelKey: 'profile', href: ROUTES.myCompany },
  { key: 'issuance', labelKey: 'issuance', href: ROUTES.identifierIssuance },
];

/** Resolves a navigation entry to its direct link, first child, or the root route. */
export const navItemHref = (item: NavItem): string => item.href ?? item.children?.[0]?.href ?? '/';
