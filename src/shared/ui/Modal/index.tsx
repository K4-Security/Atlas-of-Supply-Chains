'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';

import { useTranslation } from 'react-i18next';

import { CloseIcon } from '../icons';
import { ScrollFade } from '../ScrollFade';
import styles from './Modal.module.css';

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  closeLabel?: string;
  dismissible?: boolean;
  busy?: boolean;
  onAsk?: () => void;
  size?: 'default' | 'wide' | 'large';
};

/**
 * Renders a controlled dialog with optional confirmation on close.
 *
 * @example Open a dialog from a parent component
 *
 * ```tsx
 * <Modal open={open} onClose={() => setOpen(false)} title="Details">
 *   <p>Company details</p>
 * </Modal>
 * ```
 */
export function Modal({ open, onClose, title, children, footer, closeLabel, dismissible = true, busy = false, onAsk, size = 'default' }: ModalProps) {
  const { t } = useTranslation('common');
  const ref = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const dismissLabel = closeLabel ?? t('action.close');
  const titleId = useId();
  const left = useRef(false);
  const askToClose = onAsk ?? onClose;
  const canDismiss = dismissible && !busy;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    left.current = false;
    if (open && !dialog.open) {
      dialog.showModal();
      heading.current?.focus({ preventScroll: true });
    }
    return () => {
      left.current = true;
      if (dialog.open) dialog.close();
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      data-size={size}
      aria-labelledby={titleId}
      onClose={(e) => {
        if (e.target !== e.currentTarget || e.currentTarget.open || !open || left.current) return;
        if (busy && open && !left.current) {
          e.currentTarget.showModal();
          return;
        }
        if (onAsk && open && !left.current) {
          e.currentTarget.showModal();
          onAsk();
          return;
        }
        onClose();
      }}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        if (canDismiss) askToClose();
      }}
      onClick={(e) => {
        if (canDismiss && e.target === e.currentTarget) askToClose();
      }}
    >
      <div className={styles.panel}>
        <div className={styles.head}>
          <h2 ref={heading} id={titleId} tabIndex={-1} className={styles.title}>
            {title}
          </h2>
          <button type="button" className={styles.x} aria-label={dismissLabel} title={dismissLabel} disabled={!canDismiss} onClick={askToClose}>
            <CloseIcon aria-hidden="true" />
          </button>
        </div>
        <ScrollFade>
          <div className={styles.scroll}>
            <fieldset className={styles.body} disabled={busy} aria-busy={busy || undefined}>{children}</fieldset>
          </div>
        </ScrollFade>
        {footer && <div className={styles.footer}>{footer}</div>}
      </div>
    </dialog>
  );
}
