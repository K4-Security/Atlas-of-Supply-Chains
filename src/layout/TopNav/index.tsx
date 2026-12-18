'use client';

import Image from 'next/image';
import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';

import { BRAND_LOGO, ROUTES } from '@/shared/config';
import { useBreakpoint } from '@/shared/hooks/useBreakpoint';
import { Button } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';
import { useSidebarStore } from '@/store/sidebarStore';

import type { Locale } from '@/i18n/config';
import { LanguageSwitcher } from '../LanguageSwitcher';
import styles from './TopNav.module.css';
import { Link } from '@/i18n/navigation';

export const SIDEBAR_ID = 'app-sidebar';

type TopNavProps = {
  withMenu?: boolean;
  account?: ReactNode;
  notifications?: ReactNode;
  /** Saves the language choice; the admin pages pass their own store. */
  storeLocale?: (locale: Locale) => void;
};

export function TopNav({ withMenu = false, account, notifications, storeLocale }: TopNavProps) {
  const { collapsed, compactOpen } = useSidebarStore();
  return (
    <header className={styles.topnav} data-menu={withMenu} data-collapsed={collapsed} data-compact-open={compactOpen}>
      <div className={styles.brand}>
        {withMenu && <MenuButton className={styles.mobileOnly} />}
        <Logo />
      </div>
      {notifications}
      <LanguageSwitcher store={storeLocale} />
      {account}
    </header>
  );
}

export function Logo({ className }: { className?: string }) {
  const t = useTranslations('nav');
  const tCommon = useTranslations('common');
  return (
    <Link href={ROUTES.intro} className={[styles.logo, className].filter(Boolean).join(' ')} aria-label={t('home')}>
      <Image className={styles.mark} {...BRAND_LOGO} alt="" loading="eager" unoptimized />
      <span className={styles.mobileOnly}>{tCommon('appShort')}</span>
      <span className={styles.fullName}>{tCommon('appName')}</span>
    </Link>
  );
}

export function MenuButton({ className }: { className?: string }) {
  const t = useTranslations('nav');
  const bp = useBreakpoint();
  const { collapsed, compactOpen, drawerOpen, toggleCollapsed, setCompactOpen, setDrawerOpen } = useSidebarStore();

  let expanded: boolean;
  let label: string;
  let onClick: () => void;
  if (bp === 'mobile') {
    expanded = drawerOpen;
    label = t(drawerOpen ? 'action.closeMenu' : 'action.openMenu');
    onClick = () => setDrawerOpen(!drawerOpen);
  } else if (bp === 'compact') {
    expanded = compactOpen;
    label = t(compactOpen ? 'action.collapse' : 'action.expand');
    onClick = () => setCompactOpen(!compactOpen);
  } else {
    expanded = !collapsed;
    label = t(collapsed ? 'action.expand' : 'action.collapse');
    onClick = toggleCollapsed;
  }

  return (
    <Button
      variant="unstyled"
      type="button"
      className={[styles.menuButton, className].filter(Boolean).join(' ')}
      aria-controls={SIDEBAR_ID}
      aria-expanded={expanded}
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={bp === null}
    >
      <Icon name="menu" />
    </Button>
  );
}
