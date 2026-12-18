'use client';

import { ScrollFade } from '@/shared/ui/ScrollFade';
import { useCallback, useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { runtimeKey } from '@/i18n/runtimeKey';

import { NAV_ICON_MAP, NAV_ITEMS, navItemHref, type NavItem } from '@/layout/navigation';
import { useBreakpoint } from '@/shared/hooks/useBreakpoint';
// For Help below: import { openHelp } from '@/shared/lib/helpPanel'.
import { Button } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';
import { useSidebarStore } from '@/store/sidebarStore';

import { Logo, MenuButton, SIDEBAR_ID } from '../TopNav';
import styles from './Sidebar.module.css';
import { Link, usePathname } from '@/i18n/navigation';

export function Sidebar() {
  const t = useTranslations('nav');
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
      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>('a[href], button:not(:disabled)'),
      ).filter((element) => element.getClientRects().length > 0);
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
        <Button
          variant="unstyled"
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
              <Button
                variant="unstyled"
                type="button"
                className={styles.drawerClose}
                aria-label={t('action.closeMenu')}
                onClick={dismissOverlay}
              >
                <Icon name="close" />
              </Button>
              <MenuButton className={styles.toggle} />
              <Logo className={styles.logo} />
            </div>
            <nav className={styles.nav} aria-label={t('label')}>
              <ul className={styles.list}>
                {NAV_ITEMS.map((item) => {
                  const label = t(runtimeKey(item.labelKey));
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
                        <Icon name={NAV_ICON_MAP[item.key]} className={styles.icon} />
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
                                {t(runtimeKey(child.labelKey))}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
              {/* Help is off for now, with the drawer in app/(main)/layout.tsx; uncomment both to turn it on.
              <div className={styles.helpSlot}>
                <Button
                  variant="unstyled"
                  type="button"
                  className={styles.item}
                  aria-haspopup="dialog"
                  aria-label={t('help')}
                  title={isRail ? t('help') : undefined}
                  onClick={() => {
                    if (overlayOpen) closeTransient();
                    openHelp();
                  }}
                >
                  <Icon name="faq" className={styles.icon} />
                  <span className={styles.label}>{t('help')}</span>
                </Button>
              </div>
              */}
            </nav>
          </div>
        </ScrollFade>
      </aside>
    </>
  );
}
