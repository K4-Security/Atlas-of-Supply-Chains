import type { ReactNode } from 'react';

import { Button } from '../Button';
import { Modal } from '.';

type AlertModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  confirmLabel: string;
};

export function AlertModal({ open, onClose, title, children, confirmLabel }: AlertModalProps) {
  return (
    <Modal open={open} onClose={onClose} title={title} footer={<Button onClick={onClose}>{confirmLabel}</Button>}>
      <div role="alert">{children}</div>
    </Modal>
  );
}
