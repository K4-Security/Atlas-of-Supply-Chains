'use client';

import { useEffect, useRef } from 'react';

import { useToastStore } from '@/store/toastStore';

import styles from './Toast.module.css';

export { useToastStore, type Toast, type ToastTone } from '@/store/toastStore';

export function ToastViewport() {
  const toasts = useToastStore((s) => s.toasts);
  const ref = useRef<HTMLDivElement>(null);
  const lastId = toasts.at(-1)?.id;

  useEffect(() => {
    const el = ref.current;
    if (!el?.showPopover) return;
    if (el.matches(':popover-open')) el.hidePopover();
    if (lastId !== undefined) el.showPopover();
  }, [lastId]);

  return (
    <div ref={ref} popover="manual" className={styles.viewport} role="status" aria-live="polite">
      {toasts.map((toast) => (
        <p key={toast.id} className={styles.toast} data-tone={toast.tone}>
          {toast.message}
        </p>
      ))}
    </div>
  );
}
