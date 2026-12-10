'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useWithdrawConnectionMutation } from '@/query/connection';
import { Button } from '@/shared/ui/Button';
import { ErrorAlert } from '@/shared/ui/ErrorAlert';
import { ConfirmModal } from '@/shared/ui/Modal/ConfirmModal';
import { blocksSubmit } from '@/shared/lib/errorCause';
import { useToastStore } from '@/shared/ui/Toast';

export function WithdrawButton({ connectionId, companyName, onDone }: { connectionId: string; companyName: string; onDone: () => void }) {
  const { t } = useTranslation(['connection', 'common']);
  const [open, setOpen] = useState(false);
  const withdraw = useWithdrawConnectionMutation();
  const showToast = useToastStore((s) => s.show);
  const close = () => {
    setOpen(false);
    withdraw.reset();
  };
  return (
    <>
      <Button variant="tertiary" className="u-danger" onClick={() => setOpen(true)}>
        {t('withdraw.action')}
      </Button>
      <ConfirmModal
        open={open}
        onClose={close}
        onConfirm={() =>
          withdraw.mutate(connectionId, {
            onSuccess: () => {
              showToast(t('withdraw.done', { company: companyName }));
              close();
              onDone();
            },
          })
        }
        tone="danger"
        title={t('withdraw.title', { company: companyName })}
        confirmLabel={t('withdraw.action')}
        cancelLabel={t('action.close', { ns: 'common' })}
        busy={withdraw.isPending}
        busyLabel={t('state.submitting', { ns: 'common' })}
        confirmDisabled={blocksSubmit(withdraw.error)}
      >
        <p>{t('withdraw.body')}</p>
        <ErrorAlert error={withdraw.error} ns="connection" />
      </ConfirmModal>
    </>
  );
}
