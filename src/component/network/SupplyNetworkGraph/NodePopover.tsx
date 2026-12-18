'use client';

import { ScrollFade } from '@/shared/ui/ScrollFade';
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';

import { Button } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';

import styles from './SupplyNetworkGraph.module.css';

const WIDTH = 264;
const GAP = 28;
const EDGE = 8;

type NodePopoverProps = {
  position: { x: number; y: number } | null;
  onClose: () => void;
  children: ReactNode;
};

export function NodePopover({ position, onClose, children }: NodePopoverProps) {
  const t = useTranslations('network');
  const ref = useRef<HTMLElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [size, setSize] = useState({ canvasW: 0, canvasH: 0, height: 0 });

  useEffect(() => {
    const el = ref.current;
    const canvas = el?.parentElement;
    if (!el || !canvas) return;
    const observer = new ResizeObserver(() =>
      setSize({ canvasW: canvas.clientWidth, canvasH: canvas.clientHeight, height: el.offsetHeight }),
    );
    observer.observe(el);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  const ready = size.canvasW > 0;
  useEffect(() => {
    if (!ready) return;
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    ref.current?.focus({ preventScroll: true });
  }, [ready]);

  const dismiss = () => {
    onClose();
    if (opener.current?.isConnected) opener.current.focus({ preventScroll: true });
  };
  const width = Math.min(WIDTH, Math.max(0, size.canvasW - 2 * EDGE));
  const rightX = position ? position.x + GAP : EDGE;
  const leftX = position ? position.x - GAP - width : EDGE;
  const fitsRight = rightX + width + EDGE <= size.canvasW;
  const preferLeft = position !== null && position.x < size.canvasW / 2 && leftX >= EDGE;
  const left = preferLeft || !fitsRight ? leftX : rightX;
  const clamp = (value: number, max: number) => Math.max(EDGE, Math.min(value, max));

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    event.preventDefault();
    event.stopPropagation();
    dismiss();
  };

  return (
    <section
      ref={ref}
      className={styles.popover}
      tabIndex={-1}
      aria-label={t('detail.title')}
      style={{
        width,
        maxHeight: size.canvasH ? Math.max(0, size.canvasH - 2 * EDGE) : undefined,
        left: clamp(left, size.canvasW - width - EDGE),
        top: clamp((position?.y ?? 0) - 48, size.canvasH - size.height - EDGE),
        visibility: size.canvasW ? undefined : 'hidden',
      }}
      onKeyDown={handleKeyDown}
    >
      <Button
        variant="unstyled"
        type="button"
        className={styles.popoverClose}
        aria-label={t('detail.close')}
        onClick={dismiss}
      >
        <Icon name="close" size="md" />
      </Button>
      <ScrollFade>
        <div className={styles.popoverBody}>{children}</div>
      </ScrollFade>
    </section>
  );
}
