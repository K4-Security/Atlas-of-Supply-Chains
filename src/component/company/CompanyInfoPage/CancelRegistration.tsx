import { useState } from 'react';
import { useTranslations } from 'next-intl';

import { useCancelRegistrationMutation } from '@/query/company';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { blocksSubmit } from '@/shared/lib/errorCause';
import { ErrorAlert } from '@/shared/ui/ErrorAlert';
import { ConfirmModal } from '@/shared/ui/Modal/ConfirmModal';
import { useToastStore } from '@/shared/ui/Toast';

export function CancelRegistration() {
  const t = useTranslations('company');
  const tCommon = useTranslations('common');
  const [open, setOpen] = useState(false);
  const cancel = useCancelRegistrationMutation();
  const showToast = useToastStore((s) => s.show);
  const close = () => {
    setOpen(false);
    cancel.reset();
  };
  return (
    <Card title={t('info.cancelTitle')}>
      <p className="u-danger">{t('info.cancelDescription')}</p>
      <Button variant="tertiary" className="u-danger u-self-start" onClick={() => setOpen(true)}>
        {t('info.cancel')}
      </Button>
      <ConfirmModal
        open={open}
        onClose={close}
        onConfirm={() => cancel.mutate(undefined, { onSuccess: () => showToast(t('info.cancelled')) })}
        tone="danger"
        title={t('info.cancelConfirmTitle')}
        confirmLabel={t('info.cancel')}
        cancelLabel={tCommon('action.cancel')}
        busy={cancel.isPending}
        busyLabel={tCommon('state.submitting')}
        confirmDisabled={blocksSubmit(cancel.error)}
      >
        <ul className="u-stack-xs">
          <li>{t('info.cancelEffect.data')}</li>
          <li>{t('info.cancelEffect.kept')}</li>
          <li>{t('info.cancelEffect.partners')}</li>
          <li>{t('info.cancelEffect.logout')}</li>
        </ul>
        <ErrorAlert error={cancel.error} ns="company" />
      </ConfirmModal>
    </Card>
  );
}
