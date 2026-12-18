'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations } from 'next-intl';

import { Button } from '@/shared/ui/Button';

import type { GuideHintId, GuideTargetId } from '@/constants/guide';
import { guideSelector } from '@/lib/guide/target';
import { focusPageTitle } from '../focusPageTitle';
import { useEscape } from '../useEscape';
import styles from './Spotlight.module.css';

export type SpotlightTarget = {
  /** The id the page marked the element with through guideTarget(). */
  id: GuideTargetId;
  hint: GuideHintId;
  title: string;
  body: string;
  /** Pressing the element closes the hint, for one that opens no dialog. */
  closeOnClick?: boolean;
};

type Props = {
  step: string;
  /** In priority order: the first one on screen and usable is highlighted. */
  targets: SpotlightTarget[];
  closed: string[];
  onClose: (hint: GuideHintId) => void;
};

type Rect = { top: number; left: number; width: number; height: number };
// The viewport size is kept so a resize that leaves the target in place still re-places the panel.
type View = { index: number; rect: Rect; viewport: string };

const PAD = 4;
const GAP = 12;
const EDGE = 12;
const NARROW = 600;
const PANEL_WIDTH = 340;
const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';

const isUsable = (el: HTMLElement) =>
  el.getClientRects().length > 0 &&
  el.checkVisibility({ visibilityProperty: true }) &&
  !el.matches(':disabled, [aria-disabled="true"]');
const findTarget = (id: GuideTargetId) =>
  Array.from(document.querySelectorAll<HTMLElement>(guideSelector(id))).find(isUsable) ?? null;

/** The part of el its scrolling ancestors leave visible, or null when they or the page's own scrolling hide it all. */
function visibleRect(el: HTMLElement): Rect | null {
  const r = el.getBoundingClientRect();
  let [top, left, right, bottom] = [r.top, r.left, r.right, r.bottom];
  if (bottom < 0 || top > window.innerHeight) return null;
  for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (style.overflowX === 'visible' && style.overflowY === 'visible') continue;
    const clip = node.getBoundingClientRect();
    top = Math.max(top, clip.top);
    left = Math.max(left, clip.left);
    right = Math.min(right, clip.right);
    bottom = Math.min(bottom, clip.bottom);
  }
  if (right - left < 1 || bottom - top < 1) return null;
  return {
    top: Math.round(top),
    left: Math.round(left),
    width: Math.round(right - left),
    height: Math.round(bottom - top),
  };
}

/** Reads the targets every frame, so the ring follows scrolling and re-renders. A dialog opening over a shown hint closes it. */
function useTargetView(
  targets: SpotlightTarget[],
  closed: string[],
  onClose: (hint: GuideHintId) => void,
): View | null {
  const [view, setView] = useState<View | null>(null);
  const closeRef = useRef(onClose);
  useLayoutEffect(() => {
    closeRef.current = onClose;
  });
  // A closed hint keeps its place: the first target on screen decides, so closing it does not bring up an earlier one.
  const key = JSON.stringify(targets.map(({ id, hint }) => ({ id, hint, open: !closed.includes(hint) })));
  useEffect(() => {
    const list = JSON.parse(key) as { id: GuideTargetId; hint: GuideHintId; open: boolean }[];
    if (!list.some((x) => x.open)) return;
    let frame = 0;
    let last = 'null';
    let shown: GuideHintId | null = null;
    let scrolledTo = '';
    const read = (): View | null => {
      if (document.querySelector('dialog:modal')) {
        if (shown) closeRef.current(shown);
        return null;
      }
      const index = list.findIndex((x) => findTarget(x.id));
      const el = index === -1 || !list[index].open ? null : findTarget(list[index].id);
      if (!el) return null;
      if (scrolledTo !== list[index].id) {
        scrolledTo = list[index].id;
        // Also scrolls a sideways-scrolling table so the target is not cut off on narrow screens.
        const r = el.getBoundingClientRect();
        if (r.top < 0 || r.bottom > window.innerHeight || r.left < 0 || r.right > window.innerWidth) {
          el.scrollIntoView({ block: r.height > window.innerHeight ? 'start' : 'center', inline: 'nearest' });
        }
      }
      const rect = visibleRect(el);
      return rect && { index, rect, viewport: `${window.innerWidth}x${window.innerHeight}` };
    };
    const tick = () => {
      const next = read();
      shown = next ? list[next.index].hint : null;
      const json = JSON.stringify(next);
      if (json !== last) {
        last = json;
        setView(next);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      setView(null);
    };
  }, [key]);
  return view;
}

/** Below the hole, else above, else beside it on wide screens; pinned inside the viewport when nothing fits. */
function placePanel(hole: Rect, height: number): CSSProperties {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(PANEL_WIDTH, vw - 2 * EDGE);
  const clampLeft = (left: number) => Math.min(Math.max(EDGE, left), vw - width - EDGE);
  const clampTop = (top: number) => Math.min(Math.max(EDGE, top), vh - height - EDGE);
  const below = hole.top + hole.height + GAP;
  const above = hole.top - GAP - height;
  const alignedLeft = clampLeft(hole.left + hole.width - width);
  if (below + height <= vh - EDGE) return { top: below, left: alignedLeft, width };
  if (above >= EDGE) return { top: above, left: alignedLeft, width };
  if (vw >= NARROW) {
    const right = hole.left + hole.width + GAP;
    if (right + width <= vw - EDGE) return { top: clampTop(hole.top), left: right, width };
    const left = hole.left - GAP - width;
    if (left >= EDGE) return { top: clampTop(hole.top), left, width };
  }
  const upper = hole.top + hole.height / 2 < vh / 2;
  return { top: upper ? vh - height - EDGE : EDGE, left: clampLeft(hole.left), width };
}

/** Rings one element of the page with a short hint. It never takes focus or blocks the page, and stays out of dialogs. */
export function Spotlight({ step, targets, closed, onClose }: Props) {
  const t = useTranslations('common');
  const view = useTargetView(targets, closed, onClose);
  const target = view ? (targets[view.index] ?? null) : null;
  const panelRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | null>(null);
  const titleId = useId();

  const dismiss = () => {
    if (!target) return;
    // Focus moves only when the hint held it; otherwise the user keeps their place on the page.
    if (panelRef.current?.contains(document.activeElement)) {
      const el = findTarget(target.id);
      const focusable = el?.matches(FOCUSABLE) ? el : el?.querySelector<HTMLElement>(FOCUSABLE);
      if (focusable) focusable.focus({ preventScroll: true });
      else focusPageTitle();
    }
    onClose(target.hint);
  };
  useEscape(Boolean(target), dismiss);

  const dismissRef = useRef(dismiss);
  useLayoutEffect(() => {
    dismissRef.current = dismiss;
  });
  const clickId = target?.closeOnClick ? target.id : null;
  useEffect(() => {
    if (!clickId) return;
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest?.(guideSelector(clickId))) dismissRef.current();
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [clickId]);

  const shownId = target?.id ?? null;
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const measure = () => setHeight(Math.round(panel.getBoundingClientRect().height));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(panel);
    return () => observer.disconnect();
  }, [shownId]);

  const hole = view && {
    top: view.rect.top - PAD,
    left: view.rect.left - PAD,
    width: view.rect.width + 2 * PAD,
    height: view.rect.height + 2 * PAD,
  };
  return (
    <>
      {/* Always mounted, so the hint is announced when it appears on its own. */}
      <span className="visually-hidden" role="status">
        {target && `${step}. ${target.title}. ${target.body}`}
      </span>
      {target &&
        hole &&
        createPortal(
          <div className={styles.layer}>
            <div className={styles.ring} style={hole} aria-hidden="true" />
            <div
              ref={panelRef}
              role="region"
              aria-labelledby={titleId}
              className={styles.panel}
              style={height === null ? { visibility: 'hidden' } : placePanel(hole, height)}
            >
              <p className={styles.step}>{step}</p>
              <p id={titleId} className={styles.title}>
                {target.title}
              </p>
              <p className="u-small">{target.body}</p>
              <div className={styles.actions}>
                <Button variant="tertiary" size="small" onClick={dismiss}>
                  {t('action.close')}
                </Button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
