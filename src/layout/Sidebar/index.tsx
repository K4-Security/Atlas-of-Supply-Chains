'use client';

import { ScrollFade } from '@/shared/ui/ScrollFade';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { NAV_ICON_MAP, NAV_ITEMS, navItemHref, type NavItem } from '@/layout/navigation';
import { useBreakpoint } from '@/shared/hooks/useBreakpoint';
import { CloseIcon } from '@/shared/ui/icons';
import { useSidebarStore } from '@/store/sidebarStore';

import { Logo, MenuButton, SIDEBAR_ID } from '../TopNav';
import styles from './Sidebar.module.css';

export function Sidebar() {
  const { t } = useTranslation('nav');
  const pathname = usePathname();
  const bp = useBreakpoint();
  const { collapsed, compactOpen, drawerOpen, closeTransient } = useSidebarStore();
  const panelRef = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  const isRail = (bp === 'compact' && !compactOpen) || ((bp === 'laptop' || bp === 'desktop') && collapsed);
  const overlayOpen = (bp === 'mobile' && drawerOpen) || (bp === 'compact' && compactOpen);

  const dismissOverlay = useCallback(() => {
    closeTransient();
    opener.current?.focus({ preventScroll: true });
  }, [closeTransient]);

  useEffect(() => {
    closeTransient();
  }, [pathname, bp, closeTransient]);

  useEffect(() => {
    if (!overlayOpen) return;
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panelRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || document.querySelector('dialog[open]')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        dismissOverlay();
      }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const focusable = Array.from(panelRef.current.querySelectorAll<HTMLElement>('a[href], button:not(:disabled)'))
        .filter((element) => element.getClientRects().length > 0);
      const first = focusable[0];
      const last = focusable.at(-1);
      const active = document.activeElement;
      const outside = !panelRef.current.contains(active) || active === panelRef.current;
      if (!first || !last || (!outside && (e.shiftKey ? active !== first : active !== last))) return;
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [overlayOpen, closeTransient, dismissOverlay]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const isGroupActive = (item: NavItem) =>
    item.children ? item.children.some((c) => isActive(c.href)) : isActive(navItemHref(item));

  return (
    <>
      {overlayOpen && (
        <button
          type="button"
          className={styles.backdrop}
          aria-label={t('action.closeMenu')}
          tabIndex={-1}
          onClick={dismissOverlay}
        />
      )}
      <aside
        id={SIDEBAR_ID}
        className={styles.sidebar}
        data-collapsed={collapsed}
        data-compact-open={compactOpen}
        data-drawer-open={drawerOpen}
      >
        <ScrollFade className={styles.panel}>
          <div
            ref={panelRef}
            className={styles.panelScroll}
            tabIndex={-1}
            role={overlayOpen ? 'dialog' : undefined}
            aria-modal={overlayOpen || undefined}
            aria-label={overlayOpen ? t('label') : undefined}
          >
            <div className={styles.brand}>
              <button type="button" className={styles.drawerClose} aria-label={t('action.closeMenu')} onClick={dismissOverlay}>
                <CloseIcon aria-hidden="true" />
              </button>
              <MenuButton className={styles.toggle} />
              <Logo className={styles.logo} />
            </div>
            <nav className={styles.nav} aria-label={t('label')}>
              <ul className={styles.list}>
                {NAV_ITEMS.map((item) => {
                  const Icon = NAV_ICON_MAP[item.key];
                  const label = t(item.labelKey);
                  return (
                    <li key={item.key}>
                      <Link
                        href={navItemHref(item)}
                        className={styles.item}
                        data-active={isGroupActive(item)}
                        aria-current={!item.children && isActive(navItemHref(item)) ? 'page' : undefined}
                        aria-label={label}
                        title={isRail ? label : undefined}
                      >
                        <Icon aria-hidden="true" className={styles.icon} />
                        <span className={styles.label}>{label}</span>
                      </Link>
                      {item.children && (
                        <ul className={styles.children}>
                          {item.children.map((child) => (
                            <li key={child.href}>
                              <Link
                                href={child.href}
                                className={styles.child}
                                aria-current={isActive(child.href) ? 'page' : undefined}
                              >
                                {t(child.labelKey)}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>
        </ScrollFade>
      </aside>
    </>
  );
}
