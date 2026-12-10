import type { ReactNode } from 'react';

import { Button } from '../Button';
import { Modal } from '.';

type ConfirmModalProps = {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  children: ReactNode;
  tone: 'primary' | 'danger';
  confirmLabel: string;
  cancelLabel: string;
  busy?: boolean;
  busyLabel?: string;
  confirmDisabled?: boolean;
};

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  children,
  tone,
  confirmLabel,
  cancelLabel,
  busy = false,
  busyLabel,
  confirmDisabled = false,
}: ConfirmModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={busy}
      title={title}
      footer={
        <>
          <Button variant="tertiary" disabled={busy} onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button variant={tone} disabled={busy || confirmDisabled} onClick={onConfirm}>
            {busy && busyLabel ? busyLabel : confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </Modal>
  );
}
