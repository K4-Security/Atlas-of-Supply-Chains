'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { ROUTES } from '@/shared/config';
import { useBreakpoint } from '@/shared/hooks/useBreakpoint';
import { MenuIcon } from '@/shared/ui/icons';
import { useSidebarStore } from '@/store/sidebarStore';

import styles from './TopNav.module.css';

export const SIDEBAR_ID = 'app-sidebar';

type TopNavProps = {
  withMenu?: boolean;
  account?: ReactNode;
  notifications?: ReactNode;
};

export function TopNav({ withMenu = false, account, notifications }: TopNavProps) {
  const { collapsed, compactOpen } = useSidebarStore();
  return (
    <header className={styles.topnav} data-menu={withMenu} data-collapsed={collapsed} data-compact-open={compactOpen}>
      <div className={styles.brand}>
        {withMenu && <MenuButton className={styles.mobileOnly} />}
        <Logo />
      </div>
      {notifications}
      {account}
    </header>
  );
}

export function Logo({ className }: { className?: string }) {
  const { t } = useTranslation(['nav', 'common']);
  return (
    <Link
      href={ROUTES.intro}
      className={[styles.logo, className].filter(Boolean).join(' ')}
      aria-label={t('home')}
    >
      <Image className={styles.mark} src="/logos/asc-logo.svg" alt="" width={32} height={32} loading="eager" unoptimized />
      <span className={styles.mobileOnly}>{t('appShort', { ns: 'common' })}</span>
      <span className={styles.fullName}>{t('appName', { ns: 'common' })}</span>
    </Link>
  );
}

export function MenuButton({ className }: { className?: string }) {
  const { t } = useTranslation('nav');
  const bp = useBreakpoint();
  const { collapsed, compactOpen, drawerOpen, toggleCollapsed, setCompactOpen, setDrawerOpen } =
    useSidebarStore();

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
    <button
      type="button"
      className={[styles.menuButton, className].filter(Boolean).join(' ')}
      aria-controls={SIDEBAR_ID}
      aria-expanded={expanded}
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={bp === null}
    >
      <MenuIcon aria-hidden="true" />
    </button>
  );
}
