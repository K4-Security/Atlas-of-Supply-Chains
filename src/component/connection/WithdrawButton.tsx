'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';

import { useWithdrawConnectionMutation } from '@/query/connection';
import { Button } from '@/shared/ui/Button';
import { ErrorAlert } from '@/shared/ui/ErrorAlert';
import { ConfirmModal } from '@/shared/ui/Modal/ConfirmModal';
import { blocksSubmit } from '@/shared/lib/errorCause';
import { useToastStore } from '@/shared/ui/Toast';

export function WithdrawButton({
  connectionId,
  companyName,
  onDone,
}: {
  connectionId: string;
  companyName: string;
  onDone: () => void;
}) {
  const t = useTranslations('connection');
  const tCommon = useTranslations('common');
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
        cancelLabel={tCommon('action.close')}
        busy={withdraw.isPending}
        busyLabel={tCommon('state.submitting')}
        confirmDisabled={blocksSubmit(withdraw.error)}
      >
        <p>{t('withdraw.body')}</p>
        <ErrorAlert error={withdraw.error} ns="connection" />
      </ConfirmModal>
    </>
  );
}
