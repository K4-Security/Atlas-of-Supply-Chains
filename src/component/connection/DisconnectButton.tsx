'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';

import { useDisconnectConnectionMutation } from '@/query/connection';
import { blocksSubmit } from '@/shared/lib/errorCause';
import { Button } from '@/shared/ui/Button';
import { ErrorAlert } from '@/shared/ui/ErrorAlert';
import { ConfirmModal } from '@/shared/ui/Modal/ConfirmModal';
import { useToastStore } from '@/shared/ui/Toast';

type DisconnectButtonProps = {
  connectionId: string;
  companyName: string;
  fullWidth?: boolean;
  size?: 'small' | 'medium';
};

export function DisconnectButton({ connectionId, companyName, fullWidth, size }: DisconnectButtonProps) {
  const t = useTranslations('connection');
  const tCommon = useTranslations('common');
  const [open, setOpen] = useState(false);
  const disconnect = useDisconnectConnectionMutation();
  const showToast = useToastStore((s) => s.show);
  const close = () => {
    setOpen(false);
    disconnect.reset();
  };
  return (
    <>
      <Button variant="tertiary" className="u-danger" fullWidth={fullWidth} size={size} onClick={() => setOpen(true)}>
        {t('disconnect.action')}
      </Button>
      <ConfirmModal
        open={open}
        onClose={close}
        onConfirm={() =>
          disconnect.mutate(connectionId, {
            onSuccess: () => {
              showToast(t('disconnect.done', { company: companyName }));
              close();
            },
          })
        }
        tone="danger"
        title={t('disconnect.title', { company: companyName })}
        confirmLabel={t('disconnect.action')}
        cancelLabel={tCommon('action.cancel')}
        busy={disconnect.isPending}
        busyLabel={tCommon('state.submitting')}
        confirmDisabled={blocksSubmit(disconnect.error)}
      >
        <p>{t('disconnect.body')}</p>
        <ErrorAlert error={disconnect.error} ns="connection" />
      </ConfirmModal>
    </>
  );
}
