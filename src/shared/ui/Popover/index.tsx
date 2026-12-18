'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations } from 'next-intl';

import { Button } from '../Button';
import { Icon } from '../Icon';
import { ScrollFade } from '../ScrollFade';
import styles from './Popover.module.css';

type PopoverProps = {
  trigger: ReactNode;
  triggerLabel?: string;
  title: string;
  children: ReactNode;
  triggerVariant?: 'link' | 'button';
};

const GAP = 8;

export function Popover({ trigger, triggerLabel, title, children, triggerVariant = 'link' }: PopoverProps) {
  const t = useTranslations('common');
  const closeLabel = t('action.close');
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const open = container !== null;
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const titleId = useId();

  const close = useCallback((returnFocus: boolean) => {
    setContainer(null);
    setPos(null);
    if (returnFocus) triggerRef.current?.focus();
  }, []);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current || !panelRef.current) return;
    const anchor = triggerRef.current.getBoundingClientRect();
    const { width, height } = panelRef.current.getBoundingClientRect();
    const below = anchor.bottom + GAP;
    const top = below + height > window.innerHeight - GAP ? Math.max(GAP, anchor.top - GAP - height) : below;
    const left = Math.min(Math.max(GAP, anchor.left), window.innerWidth - width - GAP);
    setPos({ top, left: Math.max(GAP, left) });
    const frame = requestAnimationFrame(() => panelRef.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onScrollOrResize = (event: Event) => {
      if (event.target instanceof Node && panelRef.current?.contains(event.target)) return;
      close(panelRef.current?.contains(document.activeElement) ?? false);
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!panelRef.current?.contains(target) && !triggerRef.current?.contains(target)) close(false);
    };
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open, close]);

  return (
    <>
      <Button
        variant={triggerVariant === 'button' ? 'tertiary' : 'unstyled'}
        size={triggerVariant === 'button' ? 'small' : 'medium'}
        ref={triggerRef}
        type="button"
        className={triggerVariant === 'link' ? styles.trigger : undefined}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={triggerLabel}
        onClick={(event) => {
          if (open) close(false);
          else setContainer(event.currentTarget.closest<HTMLElement>('dialog[open]') ?? document.body);
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || !open || event.defaultPrevented) return;
          event.preventDefault();
          event.stopPropagation();
          close(true);
        }}
      >
        {trigger}
      </Button>
      {container &&
        createPortal(
          <div
            ref={panelRef}
            id={panelId}
            role="dialog"
            aria-labelledby={titleId}
            tabIndex={-1}
            onKeyDown={(event) => {
              if (event.key !== 'Escape' || event.defaultPrevented) return;
              event.preventDefault();
              event.stopPropagation();
              close(true);
            }}
            className={styles.panel}
            style={pos ? { top: pos.top, left: pos.left } : { visibility: 'hidden' }}
          >
            <div className={styles.head}>
              <p id={titleId} className={styles.title}>
                {title}
              </p>
              <Button
                variant="unstyled"
                type="button"
                className={styles.x}
                aria-label={closeLabel}
                title={closeLabel}
                onClick={() => close(true)}
              >
                <Icon name="close" />
              </Button>
            </div>
            <ScrollFade>
              <div className={styles.body}>{children}</div>
            </ScrollFade>
          </div>,
          container,
        )}
    </>
  );
}
